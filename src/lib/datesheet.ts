import type { DatesheetRow, ExamEntry } from "@/types/domain";

/**
 * Generate datesheet rows from exam entries.
 * Detects time-conflicts where the SAME student (semester+branch+program)
 * has two exams in overlapping slots.
 */
export interface DatesheetResult {
  rows: DatesheetRow[];
  conflicts: Array<{ a: DatesheetRow; b: DatesheetRow }>;
}

function timeKey(time: string): string {
  // Normalize "10:00 AM - 1:00 PM" → "10:00 AM-1:00 PM"
  return time.replace(/\s+/g, "").toUpperCase();
}

export function generateDatesheet(entries: ExamEntry[]): DatesheetResult {
  const rows: DatesheetRow[] = entries
    .map((e) => ({
      date: e.date,
      time: e.time,
      semester: e.semester,
      branch: e.branch,
      program: e.program,
      courseTitle: e.courseTitle,
      courseCode: e.courseCode,
    }))
    .sort((a, b) => {
      if (a.date !== b.date) return a.date.localeCompare(b.date);
      return timeKey(a.time).localeCompare(timeKey(b.time));
    });

  const conflicts: Array<{ a: DatesheetRow; b: DatesheetRow }> = [];
  for (let i = 0; i < rows.length; i++) {
    for (let j = i + 1; j < rows.length; j++) {
      const a = rows[i];
      const b = rows[j];
      if (a.date !== b.date) continue;
      if (timeKey(a.time) !== timeKey(b.time)) continue;
      // Same student cohort?
      if (a.semester === b.semester && a.branch === b.branch && a.program === b.program) {
        conflicts.push({ a, b });
      }
    }
  }
  return { rows, conflicts };
}
