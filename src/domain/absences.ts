import type { Absence, AbsenceReport, CourseGrade, Semester } from "./models.ts";

/** Construit le bilan d'absences ; les retards proviennent du relevé de notes (seule source disponible). */
export function buildAbsenceReport(year: number, absences: readonly Absence[], grades: readonly CourseGrade[] = []): AbsenceReport {
  const bySemester = new Map<number, { semester: Semester; total: number; unjustified: number }>();
  for (const a of absences) {
    const s = bySemester.get(a.semester.id) ?? { semester: a.semester, total: 0, unjustified: 0 };
    s.total += 1;
    if (!a.justified) s.unjustified += 1;
    bySemester.set(a.semester.id, s);
  }
  const justified = absences.filter((a) => a.justified).length;
  return {
    year,
    total: absences.length,
    justified,
    unjustified: absences.length - justified,
    lates: grades.reduce((acc, g) => acc + g.lates, 0),
    bySemester: [...bySemester.values()].sort((a, b) =>
      a.semester.name.localeCompare(b.semester.name, "fr", { numeric: true }),
    ),
    items: [...absences].sort((a, b) => b.date.localeCompare(a.date)),
  };
}
