import type { CourseGrade, GradeReport, Semester, SemesterGradeSummary } from "./models.ts";

const round2 = (n: number): number => Math.round(n * 100) / 100;

/**
 * Moyenne pondérée par les coefficients. Les matières sans moyenne sont ignorées ;
 * une matière au coefficient inconnu compte pour 1 (moyenne indicative).
 */
export function weightedAverage(grades: readonly CourseGrade[]): number | null {
  let sum = 0;
  let weights = 0;
  for (const g of grades) {
    if (g.average === null) continue;
    const w = g.coefficient && g.coefficient > 0 ? g.coefficient : 1;
    sum += g.average * w;
    weights += w;
  }
  return weights === 0 ? null : round2(sum / weights);
}

export function summarizeSemester(semester: Semester, grades: readonly CourseGrade[]): SemesterGradeSummary {
  return {
    semester,
    average: weightedAverage(grades),
    gradedCourses: grades.filter((g) => g.average !== null).length,
    totalCourses: grades.length,
    ects: grades.reduce((acc, g) => acc + (g.average !== null && g.average >= 10 ? (g.ects ?? 0) : 0), 0),
    absences: grades.reduce((acc, g) => acc + g.absences, 0),
    lates: grades.reduce((acc, g) => acc + g.lates, 0),
  };
}

export function buildGradeReport(year: number, grades: readonly CourseGrade[]): GradeReport {
  const bySemester = new Map<number, { semester: Semester; items: CourseGrade[] }>();
  for (const g of grades) {
    const entry = bySemester.get(g.semester.id) ?? { semester: g.semester, items: [] };
    entry.items.push(g);
    bySemester.set(g.semester.id, entry);
  }
  const semesters = [...bySemester.values()]
    .sort((a, b) => a.semester.name.localeCompare(b.semester.name, "fr", { numeric: true }))
    .map(({ semester, items }) => summarizeSemester(semester, items));

  const courses = [...grades].sort(
    (a, b) =>
      a.semester.name.localeCompare(b.semester.name, "fr", { numeric: true }) ||
      a.course.localeCompare(b.course, "fr"),
  );

  return { year, average: weightedAverage(grades), semesters, courses };
}
