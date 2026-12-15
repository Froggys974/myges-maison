// Ports (interfaces) : ce dont la couche application a besoin, sans savoir comment c'est fait.
import type {
  Absence, Banner, CourseDetail, Course, CourseGrade, Deadline, NewsArticle, Page, Partner,
  Person, Profile, Project, ProjectFile, ScheduleEvent, School, SchoolClass,
} from "../domain/models.ts";

export interface Credentials {
  readonly username: string;
  readonly password: string;
}

export interface AccessToken {
  readonly value: string;
  readonly expiresAt: number; // epoch ms
}

export interface Authenticator {
  authenticate(credentials: Credentials): Promise<AccessToken>;
}

export interface Session {
  readonly id: string;
  readonly token: AccessToken;
}

export interface SessionStore {
  create(token: AccessToken): Session;
  find(id: string): Session | null;
  delete(id: string): void;
}

export interface BinaryFile {
  readonly fileName: string;
  readonly contentType: string;
  readonly contentLength: number | null;
  readonly body: ReadableStream<Uint8Array>;
}

/** Accès aux données scolaires d'un étudiant authentifié. */
export interface SchoolGateway {
  profile(): Promise<Profile>;
  schools(): Promise<School[]>;
  years(): Promise<number[]>;
  agenda(from: Date, to: Date): Promise<ScheduleEvent[]>;
  grades(year: number): Promise<CourseGrade[]>;
  absences(year: number): Promise<Absence[]>;
  courses(year: number): Promise<Course[]>;
  course(id: number): Promise<CourseDetail>;
  teachers(year: number): Promise<Person[]>;
  classes(year: number): Promise<SchoolClass[]>;
  classmates(classId: number): Promise<Person[]>;
  projects(year: number): Promise<Project[]>;
  project(id: number): Promise<Project>;
  projectFile(file: ProjectFile): Promise<BinaryFile>;
  nextDeadlines(): Promise<Deadline[]>;
  news(page: number): Promise<Page<NewsArticle>>;
  article(id: number): Promise<NewsArticle>;
  banners(): Promise<Banner[]>;
  partners(): Promise<Partner[]>;
}

export type SchoolGatewayFactory = (token: AccessToken) => SchoolGateway;
