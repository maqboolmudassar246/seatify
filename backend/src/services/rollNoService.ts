import { ExamEntry, RollNoFormat, Student } from "../types/domain";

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
    out.push({
      rollNo: parts.join(fmt.separator),
      semester: entry.semester,
      branch: entry.branch,
      program: entry.program,
    });
  }
  return out;
}
