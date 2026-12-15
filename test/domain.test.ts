// Tests de la logique métier (fonctions pures, sans réseau).
import assert from "node:assert/strict";
import { test } from "node:test";
import { buildGradeReport, weightedAverage } from "../src/domain/grades.ts";
import type { CourseGrade } from "../src/domain/models.ts";
import { classifyEvent } from "../src/domain/schedule.ts";
import { num, safeUrl } from "../src/infrastructure/kordis/mappers.ts";

const grade = (over: Partial<CourseGrade>): CourseGrade => ({
  courseId: 1, course: "Cours", semester: { id: 1, name: "Semestre 1" }, year: 2025, teacher: null,
  coefficient: 1, ects: 2, continuousAssessment: [], continuousAverage: null, exam: null, average: null,
  bonus: 0, letter: null, absences: 0, lates: 0, ...over,
});

test("moyenne pondérée : coefficients pris en compte, matières non notées ignorées", () => {
  const avg = weightedAverage([
    grade({ average: 10, coefficient: 1 }),
    grade({ average: 16, coefficient: 2 }),
    grade({ average: null, coefficient: 5 }),
  ]);
  assert.equal(avg, 14);
  assert.equal(weightedAverage([grade({ average: null })]), null);
});

test("bilan de notes : ECTS comptés seulement pour les matières validées (≥ 10)", () => {
  const report = buildGradeReport(2025, [
    grade({ courseId: 1, average: 12, ects: 3 }),
    grade({ courseId: 2, average: 8, ects: 4 }),
    grade({ courseId: 3, average: 15, ects: 2, semester: { id: 2, name: "Semestre 2" } }),
  ]);
  assert.deepEqual(report.semesters.map((s) => [s.semester.name, s.ects]), [["Semestre 1", 3], ["Semestre 2", 2]]);
});

test("classification des événements du planning", () => {
  assert.equal(classifyEvent("Cours"), "course");
  assert.equal(classifyEvent("Examen"), "exam");
  assert.equal(classifyEvent("Soutenance"), "defense");
  assert.equal(classifyEvent(null), "other");
});

test("mapping défensif : nombres 'N.C.' et URL dangereuses neutralisés", () => {
  assert.equal(num("1.0"), 1);
  assert.equal(num("N.C."), null);
  assert.equal(safeUrl("javascript:alert(1)"), null);
  assert.equal(safeUrl("data:text/html,<script>"), null);
  assert.equal(safeUrl("https://example.org/a"), "https://example.org/a");
});
