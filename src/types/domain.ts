// Shared domain types used by frontend AND backend.
export interface RollNoFormat {
  prefix?: string;       // optional, blank by default
  branch: string;        // CSE | IMCA | ITE | CS
  year: string;          // 2023
  padding?: number;      // 2 → 01, 02, ...
  separator?: string;    // "-"
}

export interface Student {
  rollNo: string;
  semester: number;
  branch: string;
  program: string;
}

export interface ExamEntry {
  id: string;
  date: string;          // ISO yyyy-mm-dd
  time: string;          // "10:00 AM - 1:00 PM"
  semester: number;
  program: string;
  branch: string;
  courseTitle: string;
  courseCode: string;
  totalStudents: number;
  rollFormat: RollNoFormat;
}

export interface Room {
  id: string;
  name: string;
  rows: number;
  cols: number;
  capacity: number; // rows * cols
}

export interface Seat {
  row: number;
  col: number;
  rollNo: string | null;
  semester: number | null;
  branch: string | null;
}

export interface RoomAllocation {
  room: Room;
  grid: Seat[][];          // [row][col]
  assignedCount: number;
}

export interface AllocationResult {
  rooms: RoomAllocation[];
  unallocated: Student[];
  conflicts: number;
  examMeta: {
    date: string;
    time: string;
    courseTitles: string[];
    semesters: number[];
  };
}

export interface DatesheetRow {
  date: string;
  time: string;
  semester: number;
  branch: string;
  program: string;
  courseTitle: string;
  courseCode: string;
}
