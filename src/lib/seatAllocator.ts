import type {
  AllocationResult,
  Room,
  RoomAllocation,
  Seat,
  Student,
} from "@/types/domain";

/**
 * SEATIFY ALLOCATION ENGINE
 * -------------------------
 * Strict constraints (HARD):
 *   1. Two students of the SAME semester must NEVER sit immediately
 *      left, right, front, or back of one another.
 *   2. Students are distributed evenly across rooms.
 *   3. Within a room, semesters are interleaved (round-robin queue).
 *
 * Strategy:
 *   - Group students by semester, shuffle deterministically per group.
 *   - Distribute students across rooms in ratio to total demand so each
 *     room gets a balanced multi-semester pool.
 *   - For each room: order students using a max-heap round-robin
 *     (always pick from the LARGEST remaining semester pool whose top
 *     candidate doesn't violate constraints with already-placed
 *     neighbours).
 *   - Walk seats in a serpentine row order (boustrophedon) so that
 *     "next" cells are physically adjacent — easier to reason about.
 *   - On a dead-end (no valid candidate), backtrack up to MAX_BACKTRACKS
 *     by swapping the last placed seat with a later candidate.
 *
 * Returns AllocationResult with per-room grids and any unallocated
 * students (only happens if rooms are too small or one semester
 * dominates so heavily that constraints are infeasible).
 */

const MAX_BACKTRACKS = 5000;

function seededShuffle<T>(arr: T[], seed: number): T[] {
  // Mulberry32 PRNG for deterministic shuffling.
  let s = seed >>> 0;
  const rand = () => {
    s |= 0;
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const out = arr.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

function emptyGrid(room: Room): Seat[][] {
  return Array.from({ length: room.rows }, (_, r) =>
    Array.from({ length: room.cols }, (_, c) => ({
      row: r,
      col: c,
      rollNo: null,
      semester: null,
      branch: null,
    })),
  );
}

/** Serpentine traversal: row 0 L→R, row 1 R→L, row 2 L→R … */
function serpentineOrder(rows: number, cols: number): Array<[number, number]> {
  const order: Array<[number, number]> = [];
  for (let r = 0; r < rows; r++) {
    if (r % 2 === 0) {
      for (let c = 0; c < cols; c++) order.push([r, c]);
    } else {
      for (let c = cols - 1; c >= 0; c--) order.push([r, c]);
    }
  }
  return order;
}

function neighborSemesters(
  grid: Seat[][],
  r: number,
  c: number,
): Set<number> {
  const neigh: Array<[number, number]> = [
    [r, c - 1], // left
    [r, c + 1], // right
    [r - 1, c], // front
    [r + 1, c], // back
  ];
  const s = new Set<number>();
  for (const [nr, nc] of neigh) {
    if (nr < 0 || nc < 0 || nr >= grid.length || nc >= grid[0].length) continue;
    const sem = grid[nr][nc].semester;
    if (sem !== null) s.add(sem);
  }
  return s;
}

interface Pool {
  semester: number;
  students: Student[];
}

/** Distribute students into rooms proportionally. */
function distributeToRooms(
  students: Student[],
  rooms: Room[],
): Student[][] {
  const totalCapacity = rooms.reduce((s, r) => s + r.capacity, 0);
  const buckets: Student[][] = rooms.map(() => []);
  if (totalCapacity === 0) return buckets;

  // Group by semester then round-robin into rooms weighted by capacity.
  const bySem = new Map<number, Student[]>();
  for (const st of students) {
    if (!bySem.has(st.semester)) bySem.set(st.semester, []);
    bySem.get(st.semester)!.push(st);
  }

  // Build a sequence that interleaves semesters globally.
  const queues = Array.from(bySem.values()).map((g) =>
    seededShuffle(g, g.length * 7 + g[0].semester * 31),
  );
  const interleaved: Student[] = [];
  let remaining = students.length;
  while (remaining > 0) {
    queues.sort((a, b) => b.length - a.length);
    for (const q of queues) {
      if (q.length > 0) {
        interleaved.push(q.shift()!);
        remaining--;
      }
    }
  }

  // Fill rooms by capacity.
  let idx = 0;
  for (let i = 0; i < rooms.length; i++) {
    const cap = rooms[i].capacity;
    buckets[i] = interleaved.slice(idx, idx + cap);
    idx += cap;
  }
  // Anything left over stays unallocated; surfaced by caller.
  return buckets;
}

/**
 * Allocate students within ONE room using round-robin over semester
 * pools + neighbour constraint check + bounded backtracking.
 */
function allocateRoom(
  room: Room,
  students: Student[],
): { grid: Seat[][]; placed: Student[]; unplaced: Student[] } {
  const grid = emptyGrid(room);
  const order = serpentineOrder(room.rows, room.cols);

  // Build per-semester pools.
  const poolMap = new Map<number, Student[]>();
  for (const st of students) {
    if (!poolMap.has(st.semester)) poolMap.set(st.semester, []);
    poolMap.get(st.semester)!.push(st);
  }
  const pools: Pool[] = Array.from(poolMap.entries()).map(([semester, students]) => ({
    semester,
    students: seededShuffle(students, semester * 1009 + students.length),
  }));

  const placedHistory: Array<{ pos: [number, number]; student: Student; poolIdx: number }> = [];
  let backtracks = 0;
  let cursor = 0;

  while (cursor < order.length) {
    const [r, c] = order[cursor];
    const blocked = neighborSemesters(grid, r, c);

    // Sort pools by remaining size desc → keep distribution even.
    pools.sort((a, b) => b.students.length - a.students.length);

    let chosenIdx = -1;
    for (let i = 0; i < pools.length; i++) {
      if (pools[i].students.length === 0) continue;
      if (!blocked.has(pools[i].semester)) {
        chosenIdx = i;
        break;
      }
    }

    if (chosenIdx === -1) {
      // No valid pool. Try backtracking: undo last placement and try a different pool there.
      if (backtracks >= MAX_BACKTRACKS || placedHistory.length === 0) {
        break; // give up for remaining seats
      }
      backtracks++;
      const last = placedHistory.pop()!;
      const [pr, pc] = last.pos;
      grid[pr][pc] = { row: pr, col: pc, rollNo: null, semester: null, branch: null };
      // Push the student back to FRONT of its pool but mark it as "tried" by rotating.
      const pool = pools.find((p) => p.semester === last.student.semester)!;
      pool.students.push(last.student); // push to back so a different student comes up first
      cursor--;
      continue;
    }

    const student = pools[chosenIdx].students.shift()!;
    grid[r][c] = {
      row: r,
      col: c,
      rollNo: student.rollNo,
      semester: student.semester,
      branch: student.branch,
    };
    placedHistory.push({ pos: [r, c], student, poolIdx: chosenIdx });
    cursor++;
  }

  const placed = placedHistory.map((h) => h.student);
  const unplaced = pools.flatMap((p) => p.students);
  return { grid, placed, unplaced };
}

export function allocateSeats(
  students: Student[],
  rooms: Room[],
  examMeta: { date: string; time: string; courseTitles: string[]; semesters: number[] },
): AllocationResult {
  if (rooms.length === 0) {
    return { rooms: [], unallocated: students, conflicts: 0, examMeta };
  }

  const buckets = distributeToRooms(students, rooms);
  const allocations: RoomAllocation[] = [];
  const allUnplaced: Student[] = [];

  // Anything that didn't fit in any bucket due to capacity:
  const totalAssigned = buckets.reduce((s, b) => s + b.length, 0);
  if (totalAssigned < students.length) {
    allUnplaced.push(...students.slice(totalAssigned));
  }

  for (let i = 0; i < rooms.length; i++) {
    const { grid, placed, unplaced } = allocateRoom(rooms[i], buckets[i]);
    allocations.push({
      room: rooms[i],
      grid,
      assignedCount: placed.length,
    });
    allUnplaced.push(...unplaced);
  }

  // Verify no constraint violation (defensive).
  let conflicts = 0;
  for (const ra of allocations) {
    for (let r = 0; r < ra.room.rows; r++) {
      for (let c = 0; c < ra.room.cols; c++) {
        const sem = ra.grid[r][c].semester;
        if (sem === null) continue;
        const checks: Array<[number, number]> = [
          [r, c + 1],
          [r + 1, c],
        ];
        for (const [nr, nc] of checks) {
          if (nr < ra.room.rows && nc < ra.room.cols) {
            if (ra.grid[nr][nc].semester === sem) conflicts++;
          }
        }
      }
    }
  }

  return { rooms: allocations, unallocated: allUnplaced, conflicts, examMeta };
}
