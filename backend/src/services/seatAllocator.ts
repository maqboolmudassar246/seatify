import { AllocationResult, Room, RoomAllocation, Seat, Student } from "../types/domain";

/**
 * SEATIFY ALLOCATION ENGINE (Backend twin of /src/lib/seatAllocator.ts)
 * Hard constraint: same-semester students never adjacent (L/R/F/B).
 * Uses round-robin over semester pools + bounded backtracking.
 */
const MAX_BACKTRACKS = 5000;

function seededShuffle<T>(arr: T[], seed: number): T[] {
  let s = seed >>> 0;
  const rand = () => {
    s |= 0; s = (s + 0x6d2b79f5) | 0;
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

const emptyGrid = (room: Room): Seat[][] =>
  Array.from({ length: room.rows }, (_, r) =>
    Array.from({ length: room.cols }, (_, c) => ({
      row: r, col: c, rollNo: null, semester: null, branch: null,
    })),
  );

function serpentine(rows: number, cols: number): Array<[number, number]> {
  const order: Array<[number, number]> = [];
  for (let r = 0; r < rows; r++) {
    if (r % 2 === 0) for (let c = 0; c < cols; c++) order.push([r, c]);
    else for (let c = cols - 1; c >= 0; c--) order.push([r, c]);
  }
  return order;
}

function neighborSemesters(grid: Seat[][], r: number, c: number): Set<number> {
  const s = new Set<number>();
  const cells: Array<[number, number]> = [[r, c-1],[r, c+1],[r-1, c],[r+1, c]];
  for (const [nr, nc] of cells) {
    if (nr < 0 || nc < 0 || nr >= grid.length || nc >= grid[0].length) continue;
    const sem = grid[nr][nc].semester;
    if (sem !== null) s.add(sem);
  }
  return s;
}

function distributeToRooms(students: Student[], rooms: Room[]): Student[][] {
  const buckets: Student[][] = rooms.map(() => []);
  if (rooms.length === 0) return buckets;
  const bySem = new Map<number, Student[]>();
  for (const st of students) {
    if (!bySem.has(st.semester)) bySem.set(st.semester, []);
    bySem.get(st.semester)!.push(st);
  }
  const queues = Array.from(bySem.values()).map((g) => seededShuffle(g, g.length * 7 + g[0].semester * 31));
  const interleaved: Student[] = [];
  let remaining = students.length;
  while (remaining > 0) {
    queues.sort((a, b) => b.length - a.length);
    for (const q of queues) {
      if (q.length > 0) { interleaved.push(q.shift()!); remaining--; }
    }
  }
  let idx = 0;
  for (let i = 0; i < rooms.length; i++) {
    buckets[i] = interleaved.slice(idx, idx + rooms[i].capacity);
    idx += rooms[i].capacity;
  }
  return buckets;
}

interface Pool { semester: number; students: Student[] }

function allocateRoom(room: Room, students: Student[]) {
  const grid = emptyGrid(room);
  const order = serpentine(room.rows, room.cols);
  const poolMap = new Map<number, Student[]>();
  for (const st of students) {
    if (!poolMap.has(st.semester)) poolMap.set(st.semester, []);
    poolMap.get(st.semester)!.push(st);
  }
  const pools: Pool[] = Array.from(poolMap.entries()).map(([semester, students]) => ({
    semester, students: seededShuffle(students, semester * 1009 + students.length),
  }));

  const history: Array<{ pos: [number, number]; student: Student }> = [];
  let backtracks = 0, cursor = 0;

  while (cursor < order.length) {
    const [r, c] = order[cursor];
    const blocked = neighborSemesters(grid, r, c);
    pools.sort((a, b) => b.students.length - a.students.length);
    let chosen = -1;
    for (let i = 0; i < pools.length; i++) {
      if (pools[i].students.length === 0) continue;
      if (!blocked.has(pools[i].semester)) { chosen = i; break; }
    }
    if (chosen === -1) {
      if (backtracks >= MAX_BACKTRACKS || history.length === 0) break;
      backtracks++;
      const last = history.pop()!;
      const [pr, pc] = last.pos;
      grid[pr][pc] = { row: pr, col: pc, rollNo: null, semester: null, branch: null };
      const pool = pools.find((p) => p.semester === last.student.semester)!;
      pool.students.push(last.student);
      cursor--;
      continue;
    }
    const st = pools[chosen].students.shift()!;
    grid[r][c] = { row: r, col: c, rollNo: st.rollNo, semester: st.semester, branch: st.branch };
    history.push({ pos: [r, c], student: st });
    cursor++;
  }

  return {
    grid,
    placed: history.map((h) => h.student),
    unplaced: pools.flatMap((p) => p.students),
  };
}

export function allocateSeats(
  students: Student[],
  rooms: Room[],
  examMeta: AllocationResult["examMeta"],
): AllocationResult {
  if (rooms.length === 0) return { rooms: [], unallocated: students, conflicts: 0, examMeta };
  const buckets = distributeToRooms(students, rooms);
  const allocations: RoomAllocation[] = [];
  const allUnplaced: Student[] = [];
  const total = buckets.reduce((s, b) => s + b.length, 0);
  if (total < students.length) allUnplaced.push(...students.slice(total));
  for (let i = 0; i < rooms.length; i++) {
    const { grid, placed, unplaced } = allocateRoom(rooms[i], buckets[i]);
    allocations.push({ room: rooms[i], grid, assignedCount: placed.length });
    allUnplaced.push(...unplaced);
  }
  let conflicts = 0;
  for (const ra of allocations) {
    for (let r = 0; r < ra.room.rows; r++) {
      for (let c = 0; c < ra.room.cols; c++) {
        const sem = ra.grid[r][c].semester;
        if (sem === null) continue;
        const ck: Array<[number, number]> = [[r, c+1],[r+1, c]];
        for (const [nr, nc] of ck) {
          if (nr < ra.room.rows && nc < ra.room.cols && ra.grid[nr][nc].semester === sem) conflicts++;
        }
      }
    }
  }
  return { rooms: allocations, unallocated: allUnplaced, conflicts, examMeta };
}
