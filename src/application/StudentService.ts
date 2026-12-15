import { buildAbsenceReport } from "../domain/absences.ts";
import { buildGradeReport } from "../domain/grades.ts";
import type {
  AbsenceReport, Banner, Course, CourseDetail, Dashboard, Deadline, GradeReport, NewsArticle, Page,
  Partner, Person, Profile, Project, ScheduleEvent, School, SchoolClass,
} from "../domain/models.ts";
import { byStart, dayRange } from "../domain/schedule.ts";
import { NotFoundError, ValidationError } from "./errors.ts";
import type { BinaryFile, SchoolGateway } from "./ports.ts";

const MAX_SCHEDULE_RANGE_DAYS = 62;
const DAY_MS = 86_400_000;

/** Cas d'usage d'un étudiant connecté. Une instance par requête (liée à un jeton). */
export class StudentService {
  readonly #gateway: SchoolGateway;
  readonly #now: () => Date;

  constructor(gateway: SchoolGateway, now: () => Date = () => new Date()) {
    this.#gateway = gateway;
    this.#now = now;
  }

  profile(): Promise<Profile> { return this.#gateway.profile(); }
  schools(): Promise<School[]> { return this.#gateway.schools(); }
  years(): Promise<number[]> { return this.#gateway.years().then((ys) => [...ys].sort((a, b) => b - a)); }

  async schedule(from: Date, to: Date): Promise<ScheduleEvent[]> {
    if (!(from < to)) throw new ValidationError("La date de fin doit suivre la date de début");
    if (to.getTime() - from.getTime() > MAX_SCHEDULE_RANGE_DAYS * DAY_MS) {
      throw new ValidationError(`Intervalle limité à ${MAX_SCHEDULE_RANGE_DAYS} jours`);
    }
    return (await this.#gateway.agenda(from, to)).sort(byStart);
  }

  async gradeReport(year: number): Promise<GradeReport> {
    return buildGradeReport(year, await this.#gateway.grades(year));
  }

  async absenceReport(year: number): Promise<AbsenceReport> {
    const [absences, grades] = await Promise.all([this.#gateway.absences(year), this.#gateway.grades(year)]);
    return buildAbsenceReport(year, absences, grades);
  }

  courses(year: number): Promise<Course[]> { return this.#gateway.courses(year); }
  course(id: number): Promise<CourseDetail> { return this.#gateway.course(id); }
  teachers(year: number): Promise<Person[]> { return this.#gateway.teachers(year); }
  async classes(year: number): Promise<SchoolClass[]> {
    const unique = new Map((await this.#gateway.classes(year)).map((c) => [c.id, c]));
    return [...unique.values()];
  }
  classmates(classId: number): Promise<Person[]> { return this.#gateway.classmates(classId); }

  async projects(year: number): Promise<Project[]> {
    const projects = await this.#gateway.projects(year);
    return projects.sort((a, b) => (b.updatedAt ?? "").localeCompare(a.updatedAt ?? ""));
  }

  project(id: number): Promise<Project> { return this.#gateway.project(id); }

  /** Télécharge un fichier en vérifiant qu'il appartient bien au projet indiqué. */
  async projectFile(projectId: number, fileId: number): Promise<BinaryFile> {
    const project = await this.#gateway.project(projectId);
    const file = project.files.find((f) => f.id === fileId);
    if (!file) throw new NotFoundError("Fichier introuvable dans ce projet");
    return this.#gateway.projectFile(file);
  }

  async deadlines(): Promise<Deadline[]> {
    const items = await this.#gateway.nextDeadlines();
    return items.sort((a, b) => (a.deadline ?? "9999").localeCompare(b.deadline ?? "9999"));
  }

  news(page: number): Promise<Page<NewsArticle>> { return this.#gateway.news(page); }
  article(id: number): Promise<NewsArticle> { return this.#gateway.article(id); }

  async banners(): Promise<Banner[]> {
    const now = this.#now().toISOString();
    const items = await this.#gateway.banners();
    return items
      .filter((b) => (!b.start || b.start <= now) && (!b.end || b.end >= now))
      .sort((a, b) => a.order - b.order);
  }

  partners(): Promise<Partner[]> { return this.#gateway.partners(); }

  /** Vue d'ensemble : chaque bloc est chargé indépendamment, un échec partiel n'empêche pas l'affichage. */
  async dashboard(): Promise<Dashboard> {
    const now = this.#now();
    const { from: todayStart, to: todayEnd } = dayRange(now);
    const weekEnd = new Date(todayStart.getTime() + 8 * DAY_MS);
    const warnings: string[] = [];
    const settle = async <T>(label: string, p: Promise<T>): Promise<T | null> => {
      try { return await p; } catch { warnings.push(label); return null; }
    };

    const [profile, years, events, deadlines, banners] = await Promise.all([
      settle("profil", this.profile()),
      settle("années", this.years()),
      settle("planning", this.schedule(todayStart, weekEnd)),
      settle("rendus", this.deadlines()),
      settle("annonces", this.banners()),
    ]);

    const year = years?.[0] ?? null;
    const [grades, absences] = year === null
      ? [null, null]
      : await Promise.all([settle("notes", this.gradeReport(year)), settle("absences", this.absenceReport(year))]);

    const nowIso = now.toISOString();
    const todayStartIso = todayStart.toISOString();
    const todayEndIso = todayEnd.toISOString();
    return {
      profile,
      year,
      today: (events ?? []).filter((e) => e.start < todayEndIso && e.end > todayStartIso),
      upcoming: (events ?? []).filter((e) => e.start >= todayEndIso),
      deadlines: (deadlines ?? []).filter((d) => !d.deadline || d.deadline >= nowIso),
      banners: banners ?? [],
      stats: {
        average: grades?.average ?? null,
        unjustifiedAbsences: absences?.unjustified ?? null,
        lates: absences?.lates ?? null,
      },
      warnings,
    };
  }
}
