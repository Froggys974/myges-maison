// Traduction DTO Kordis -> modèle métier. Seul endroit qui connaît les noms de champs distants.
import type {
  Absence, Banner, Course, CourseDetail, CourseGrade, Deadline, NewsArticle, Page, Partner, Person,
  Profile, Project, ProjectStep, Room, ScheduleEvent, School, SchoolClass, Semester,
} from "../../domain/models.ts";
import { classifyEvent } from "../../domain/schedule.ts";
import type * as Dto from "./dtos.ts";

// ---------- helpers ----------

const str = (v: unknown): string | null => (typeof v === "string" && v.trim() ? v.trim() : null);
const int = (v: unknown): number | null => (typeof v === "number" && Number.isFinite(v) ? v : null);

/** "1.0" -> 1, "N.C." -> null, 2 -> 2 */
export const num = (v: unknown): number | null => {
  if (typeof v === "number" && Number.isFinite(v)) return v;
  if (typeof v === "string") {
    const n = Number(v.replace(",", "."));
    return Number.isFinite(n) && v.trim() !== "" ? n : null;
  }
  return null;
};

export const isoDate = (ms: unknown): string | null =>
  typeof ms === "number" && Number.isFinite(ms) && ms > 0 ? new Date(ms).toISOString() : null;

/** N'accepte que des URL http(s) : évite javascript:, data:, etc. */
export const safeUrl = (v: unknown): string | null => {
  const s = str(v);
  if (!s) return null;
  try {
    const u = new URL(s);
    return u.protocol === "https:" || u.protocol === "http:" ? u.toString() : null;
  } catch {
    return null;
  }
};

export const linkHref = (links: unknown, rel: string): string | null => {
  if (Array.isArray(links)) return safeUrl(links.find((l) => l?.rel === rel)?.href);
  if (links && typeof links === "object") return safeUrl((links as Record<string, { href?: string }>)[rel]?.href);
  return null;
};

const semester = (id: unknown, name: unknown): Semester => ({ id: int(id) ?? 0, name: str(name) ?? "Sans semestre" });

const KIND_LABELS = { course: "Cours", exam: "Examen", defense: "Soutenance", other: "Autre" } as const;

// ---------- mappers ----------

export function toProfile(d: Dto.ProfileDto): Profile {
  const line1 = str(d.address1);
  return {
    id: d.uid,
    studentId: str(d.student_id) ?? String(d.uid),
    civility: str(d.civility),
    firstName: str(d.firstname) ?? "",
    lastName: str(d.name) ?? "",
    birthday: isoDate(d.birthday),
    birthplace: str(d.birthplace),
    nationality: str(d.nationality),
    schoolEmail: str(d.email),
    personalEmail: str(d.personal_mail),
    phone: str(d.mobile) ?? str(d.telephone),
    address: line1
      ? { line1, line2: str(d.address2), zipCode: str(d.zipcode) ?? "", city: str(d.city) ?? "", country: str(d.country) ?? "" }
      : null,
    photoUrl: linkHref(d._links ?? d.links, "photo"),
  };
}

export const toSchool = (d: Dto.SchoolDto): School => ({ id: d.puid, code: str(d.name) ?? "", description: str(d.description) ?? "" });

export function toRoom(d: Dto.RoomDto): Room {
  const lat = num(d.latitude);
  const lng = num(d.longitude);
  return {
    id: d.room_id,
    name: str(d.name) ?? "Salle",
    floor: str(d.floor),
    campus: str(d.campus),
    color: /^#[0-9a-f]{3,8}$/i.test(d.color ?? "") ? d.color! : null,
    coordinates: lat !== null && lng !== null ? { lat, lng } : null,
  };
}

export function toScheduleEvent(d: Dto.AgendaDto): ScheduleEvent {
  const kind = classifyEvent(d.type);
  return {
    id: d.reservation_id,
    title: str(d.name) ?? str(d.discipline?.name) ?? "Sans titre",
    kind,
    kindLabel: str(d.type) ?? KIND_LABELS[kind],
    modality: str(d.modality),
    start: isoDate(d.start_date) ?? new Date(0).toISOString(),
    end: isoDate(d.end_date) ?? isoDate(d.start_date) ?? new Date(0).toISOString(),
    rooms: (d.rooms ?? []).map(toRoom),
    teacher: str(d.teacher) ?? str(d.discipline?.teacher),
    courseId: int(d.discipline?.rc_id),
    semester: str(d.discipline?.trimester),
    group: str(d.discipline?.student_group_name),
    comment: str(d.comment),
  };
}

export function toCourseGrade(d: Dto.GradeDto): CourseGrade {
  const teacher = [str(d.teacher_first_name), str(d.teacher_last_name)].filter(Boolean).join(" ");
  const cc = (d.grades ?? []).filter((g): g is number => typeof g === "number");
  return {
    courseId: d.rc_id,
    course: str(d.course) ?? "Matière",
    semester: semester(d.trimester, d.trimester_name),
    year: int(d.year) ?? 0,
    teacher: teacher || null,
    coefficient: num(d.coef),
    ects: num(d.ects),
    continuousAssessment: cc,
    continuousAverage: cc.length ? num(d.ccaverage) : null,
    exam: num(d.exam),
    average: num(d.average),
    bonus: num(d.bonus) ?? 0,
    letter: str(d.letter_mark),
    absences: int(d.absences) ?? 0,
    lates: int(d.lates) ?? 0,
  };
}

export const toAbsence = (d: Dto.AbsenceDto): Absence => ({
  date: isoDate(d.date) ?? new Date(0).toISOString(),
  course: str(d.course_name) ?? "Cours",
  justified: d.justified === true,
  semester: semester(d.trimester, d.trimester_name),
  year: int(d.year) ?? 0,
});

export const toCourse = (d: Dto.CourseDto): Course => ({
  id: d.rc_id,
  name: str(d.name) ?? "Cours",
  teacher: str(d.teacher),
  teacherId: int(d.teacher_id),
  semester: semester(d.trimester_id, d.trimester),
  year: int(d.year) ?? 0,
  group: str(d.student_group_name),
  studentCount: int(d.nb_students),
  coefficient: num(d.coef) || null,
  ects: num(d.ects) || null,
  hasDocuments: d.has_documents === true,
  hasGrades: d.has_grades === true,
});

export const toCourseDetail = (d: Dto.CourseDetailDto): CourseDetail => ({
  id: d.rc_id,
  name: str(d.name) ?? "Cours",
  teacher: str(d.teacher),
  teacherId: int(d.teacher_id),
  promotion: str(d.promotion),
  semester: str(d.trimester),
  year: int(d.year) ?? 0,
  studentCount: int(d.nb_students),
});

export const toPerson = (d: Dto.PersonDto): Person => ({
  id: d.uid,
  firstName: str(d.firstname) ?? "",
  lastName: str(d.lastname) ?? "",
  email: str(d.email),
  photoUrl: linkHref(d.links, "photo"),
});

export const toSchoolClass = (d: Dto.ClassDto): SchoolClass => ({
  id: d.puid,
  name: str(d.name) ?? "Classe",
  description: str(d.description) ?? "",
  promotion: str(d.promotion) ?? "",
  school: str(d.school) ?? "",
  year: int(d.year) ?? 0,
});

const toStep = (d: Dto.ProjectStepDto): ProjectStep => ({
  id: d.psp_id,
  number: int(d.psp_number) ?? 0,
  type: str(d.psp_type) ?? "Étape",
  description: str(d.psp_desc),
  deadline: isoDate(d.psp_limit_date),
  submissions: (d.files ?? []).map((f) => ({
    id: f.psf_id,
    name: str(f.psf_name) ?? "Fichier",
    description: str(f.psf_desc),
    fileType: str(f.psf_file_type),
    sizeBytes: int(f.psf_file_size),
    uploadedAt: isoDate(f.psf_begin_upload),
    groupId: int(f.pgr_id),
    userId: int(f.u_id),
    role: str(f.psf_role_user),
  })),
});

export function toProject(d: Dto.ProjectDto): Project {
  return {
    id: d.project_id,
    name: str(d.name) ?? "Projet",
    course: str(d.course_name) ?? "",
    courseId: int(d.rc_id),
    author: str(d.author),
    year: int(d.year) ?? 0,
    semesterId: int(d.trimester_id),
    isDraft: d.is_draft === true,
    createdAt: isoDate(d.project_create_date),
    updatedAt: isoDate(d.update_date),
    format: {
      subject: str(d.project_type_subject),
      grouping: str(d.project_type_group),
      groupSize: { min: int(d.project_min_student_group), max: int(d.project_max_student_group) },
      presentation: str(d.project_type_presentation),
      presentationDetails: str(d.project_type_presentation_details),
      presentationMinutes: int(d.project_presentation_duration),
      hearing: str(d.project_hearing_presentation),
      personalWorkHours: int(d.project_personal_work),
    },
    content: {
      teachingGoals: str(d.project_teaching_goals),
      detailedPlan: str(d.project_detail_plan),
      references: str(d.project_ref_books),
      tools: str(d.project_computing_tools),
    },
    steps: (d.steps ?? []).map(toStep).sort((a, b) => a.number - b.number),
    files: (d.project_files ?? []).map((f) => ({
      id: f.pf_id,
      title: str(f.pf_title) ?? "Document",
      fileName: str(f.pf_file) ?? `document-${f.pf_id}`,
      createdAt: isoDate(f.pf_crea_date),
    })),
    groups: (d.groups ?? []).map((g) => ({
      id: g.project_group_id,
      name: str(g.group_name) ?? `Groupe ${g.project_group_id}`,
      presentationDate: isoDate(g.date_presentation),
      subjectValidated: g.subject_validated === true,
      teacherComment: str(g.teacher_comment),
      members: (g.project_group_students ?? []).map((s) => ({
        id: s.u_id,
        firstName: str(s.firstname) ?? "",
        lastName: str(s.name) ?? "",
        className: str(s.classe),
      })),
    })),
    logs: (d.project_group_logs ?? [])
      .map((l) => ({
        id: l.pgl_id,
        author: str(l.pgl_author) ?? "",
        role: str(l.pgl_role_user),
        description: str(l.pgl_describe) ?? "",
        action: str(l.pgl_type_action),
        date: isoDate(l.pgl_date),
        groupId: int(l.pgr_id),
      }))
      .sort((a, b) => (b.date ?? "").localeCompare(a.date ?? "")),
  };
}

export const toDeadline = (d: Dto.NextStepDto): Deadline => ({
  projectId: d.pro_id,
  projectName: str(d.pro_name) ?? "Projet",
  course: str(d.course_name) ?? "",
  stepId: d.psp_id,
  stepNumber: int(d.psp_number) ?? 0,
  type: str(d.psp_type) ?? "Rendu",
  description: str(d.psp_desc),
  deadline: isoDate(d.psp_limit_date),
  groupId: int(d.group_id),
});

export const toNewsArticle = (d: Dto.NewsDto): NewsArticle => ({
  id: d.ne_id,
  title: str(d.title) ?? "Actualité",
  author: str(d.author),
  summary: str(d.summary),
  html: str(d.html),
  publishedAt: isoDate(d.date),
  updatedAt: isoDate(d.update_date),
  imageUrl: linkHref(d.links, "photo"),
});

export function toPage<D, T>(d: Dto.SpringPage<D>, map: (x: D) => T): Page<T> {
  const items = (d.content ?? []).map(map);
  return {
    items,
    page: int(d.number) ?? 0,
    pageSize: int(d.size) ?? items.length,
    totalItems: int(d.total_elements) ?? items.length,
    totalPages: int(d.total_pages) ?? 1,
  };
}

export const toBanner = (d: Dto.BannerDto): Banner => ({
  id: d.ba_id,
  title: str(d.title) ?? "",
  description: str(d.description),
  author: str(d.author),
  imageUrl: safeUrl(d.image),
  url: safeUrl(d.url),
  order: int(d.display_order) ?? 0,
  start: isoDate(d.begin_date),
  end: isoDate(d.end_date),
});

export const toPartner = (d: Dto.PartnerDto): Partner => ({
  id: d.partner_id,
  name: str(d.name) ?? "Partenaire",
  imageUrl: safeUrl(d.medium_image_url) ?? safeUrl(d.small_image_url),
  url: safeUrl(d.link),
  html: str(d.content),
});
