import type {
  Absence, Banner, Course, CourseDetail, CourseGrade, Deadline, NewsArticle, Page, Partner, Person,
  Profile, Project, ProjectFile, ScheduleEvent, School, SchoolClass,
} from "../../domain/models.ts";
import type { BinaryFile, SchoolGateway } from "../../application/ports.ts";
import type * as Dto from "./dtos.ts";
import type { KordisClient } from "./KordisClient.ts";
import * as map from "./mappers.ts";

const list = <T>(v: T[] | null | undefined): T[] => (Array.isArray(v) ? v : []);

const MIME_BY_EXT: Record<string, string> = {
  pdf: "application/pdf", zip: "application/zip", png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", txt: "text/plain",
};

/** Implémentation du port SchoolGateway au-dessus de l'API Kordis. */
export class KordisSchoolGateway implements SchoolGateway {
  readonly #client: KordisClient;

  constructor(client: KordisClient) {
    this.#client = client;
  }

  async profile(): Promise<Profile> {
    return map.toProfile(await this.#client.get<Dto.ProfileDto>("/me/profile"));
  }

  async schools(): Promise<School[]> {
    return list(await this.#client.get<Dto.SchoolDto[]>("/me/schools")).map(map.toSchool);
  }

  async years(): Promise<number[]> {
    return list(await this.#client.get<number[]>("/me/years")).filter(Number.isInteger);
  }

  async agenda(from: Date, to: Date): Promise<ScheduleEvent[]> {
    const raw = await this.#client.get<Dto.AgendaDto[]>("/me/agenda", { start: from.getTime(), end: to.getTime() });
    return list(raw).map(map.toScheduleEvent);
  }

  async grades(year: number): Promise<CourseGrade[]> {
    return list(await this.#client.get<Dto.GradeDto[]>(`/me/${year}/grades`)).map(map.toCourseGrade);
  }

  async absences(year: number): Promise<Absence[]> {
    return list(await this.#client.get<Dto.AbsenceDto[]>(`/me/${year}/absences`)).map(map.toAbsence);
  }

  async courses(year: number): Promise<Course[]> {
    return list(await this.#client.get<Dto.CourseDto[]>(`/me/${year}/courses`)).map(map.toCourse);
  }

  async course(id: number): Promise<CourseDetail> {
    return map.toCourseDetail(await this.#client.get<Dto.CourseDetailDto>(`/me/courses/${id}`));
  }

  async teachers(year: number): Promise<Person[]> {
    return list(await this.#client.get<Dto.PersonDto[]>(`/me/${year}/teachers`)).map(map.toPerson);
  }

  async classes(year: number): Promise<SchoolClass[]> {
    return list(await this.#client.get<Dto.ClassDto[]>(`/me/${year}/classes`)).map(map.toSchoolClass);
  }

  async classmates(classId: number): Promise<Person[]> {
    return list(await this.#client.get<Dto.PersonDto[]>(`/me/classes/${classId}/students`)).map(map.toPerson);
  }

  async projects(year: number): Promise<Project[]> {
    return list(await this.#client.get<Dto.ProjectDto[]>(`/me/${year}/projects`)).map(map.toProject);
  }

  async project(id: number): Promise<Project> {
    return map.toProject(await this.#client.get<Dto.ProjectDto>(`/me/projects/${id}`));
  }

  async projectFile(file: ProjectFile): Promise<BinaryFile> {
    const res = await this.#client.stream(`/me/projectFiles/${file.id}`);
    const ext = /\.([a-z0-9]{1,8})$/i.exec(file.fileName)?.[1]?.toLowerCase() ?? "";
    const length = Number(res.headers.get("content-length"));
    return {
      fileName: ext && !file.title.toLowerCase().endsWith(`.${ext}`) ? `${file.title}.${ext}` : file.title,
      contentType: MIME_BY_EXT[ext] ?? "application/octet-stream",
      contentLength: Number.isFinite(length) && length > 0 ? length : null,
      body: res.body!,
    };
  }

  async nextDeadlines(): Promise<Deadline[]> {
    return list(await this.#client.get<Dto.NextStepDto[]>("/me/nextProjectSteps")).map(map.toDeadline);
  }

  async news(page: number): Promise<Page<NewsArticle>> {
    const raw = await this.#client.get<Dto.SpringPage<Dto.NewsDto>>("/me/news", { page, size: 12 });
    return map.toPage(raw ?? {}, map.toNewsArticle);
  }

  async article(id: number): Promise<NewsArticle> {
    return map.toNewsArticle(await this.#client.get<Dto.NewsDto>(`/me/news/${id}`));
  }

  async banners(): Promise<Banner[]> {
    const raw = await this.#client.get<Dto.SpringPage<Dto.BannerDto>>("/me/news/banners");
    return list(raw?.content).map(map.toBanner);
  }

  async partners(): Promise<Partner[]> {
    return list(await this.#client.get<Dto.PartnerDto[]>("/me/partners")).map(map.toPartner);
  }
}
