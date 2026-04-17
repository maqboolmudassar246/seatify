import { DatesheetRow, ExamEntry } from "../types/domain";

const norm = (t: string) => t.replace(/\s+/g, "").toUpperCase();

export function generateDatesheet(entries: ExamEntry[]) {
  const rows: DatesheetRow[] = entries
    .map((e) => ({
      date: e.date, time: e.time, semester: e.semester, branch: e.branch,
      program: e.program, courseTitle: e.courseTitle, courseCode: e.courseCode,
    }))
    .sort((a, b) => a.date.localeCompare(b.date) || norm(a.time).localeCompare(norm(b.time)));
  const conflicts: Array<{ a: DatesheetRow; b: DatesheetRow }> = [];
  for (let i = 0; i < rows.length; i++) {
    for (let j = i + 1; j < rows.length; j++) {
      const a = rows[i], b = rows[j];
      if (a.date === b.date && norm(a.time) === norm(b.time) &&
          a.semester === b.semester && a.branch === b.branch && a.program === b.program) {
        conflicts.push({ a, b });
      }
    }
  }
  return { rows, conflicts };
}
