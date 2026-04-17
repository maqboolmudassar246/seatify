// Mirror of /src/types/domain.ts so the backend is self-contained.
export interface RollNoFormat {
  prefix?: string;
  branch: string;
  year: string;
  padding?: number;
  separator?: string;
}
export interface Student {
  rollNo: string;
  semester: number;
  branch: string;
  program: string;
}
export interface ExamEntry {
  id: string;
  date: string;
  time: string;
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
  capacity: number;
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
  grid: Seat[][];
  assignedCount: number;
}
export interface AllocationResult {
  rooms: RoomAllocation[];
  unallocated: Student[];
  conflicts: number;
  examMeta: { date: string; time: string; courseTitles: string[]; semesters: number[] };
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
