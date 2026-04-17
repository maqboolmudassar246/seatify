import type { ExamEntry, RollNoFormat, Student } from "@/types/domain";

/**
 * Generate roll numbers for one exam entry.
 * Format example: 01-CSE-2023 → 01-CSE-2023 ... 67-CSE-2023
 */
export function generateRollNos(entry: ExamEntry): Student[] {
  const fmt: Required<RollNoFormat> = {
    prefix: entry.rollFormat.prefix ?? "",
    branch: entry.rollFormat.branch || entry.branch,
    year: entry.rollFormat.year,
    padding: entry.rollFormat.padding ?? 2,
    separator: entry.rollFormat.separator ?? "-",
  };

  const out: Student[] = [];
  for (let i = 1; i <= entry.totalStudents; i++) {
    const num = String(i).padStart(fmt.padding, "0");
    const parts = [fmt.prefix, num, fmt.branch, fmt.year].filter(Boolean);
    const rollNo = parts.join(fmt.separator);
    out.push({
      rollNo,
      semester: entry.semester,
      branch: entry.branch,
      program: entry.program,
    });
  }
  return out;
}

export function generateAllRollNos(entries: ExamEntry[]): Student[] {
  return entries.flatMap(generateRollNos);
}
