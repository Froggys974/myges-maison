// Modèle métier de l'application, indépendant du format de l'API Kordis.
// Toutes les dates sont transportées en ISO 8601.

export type IsoDateTime = string;

export interface Page<T> {
  readonly items: T[];
  readonly page: number;
  readonly pageSize: number;
  readonly totalItems: number;
  readonly totalPages: number;
}

// ---------- Identité ----------

export interface Address {
  readonly line1: string;
  readonly line2: string | null;
  readonly zipCode: string;
  readonly city: string;
  readonly country: string;
}

export interface Profile {
  readonly id: number;
  readonly studentId: string;
  readonly civility: string | null;
  readonly firstName: string;
  readonly lastName: string;
  readonly birthday: IsoDateTime | null;
  readonly birthplace: string | null;
  readonly nationality: string | null;
  readonly schoolEmail: string | null;
  readonly personalEmail: string | null;
  readonly phone: string | null;
  readonly address: Address | null;
  readonly photoUrl: string | null;
}

export interface School {
  readonly id: number;
  readonly code: string;
  readonly description: string;
}

export interface Person {
  readonly id: number;
  readonly firstName: string;
  readonly lastName: string;
  readonly email: string | null;
  readonly photoUrl: string | null;
}

export interface SchoolClass {
  readonly id: number;
  readonly name: string;
  readonly description: string;
  readonly promotion: string;
  readonly school: string;
  readonly year: number;
}

// ---------- Planning ----------

export type EventKind = "course" | "exam" | "defense" | "other";

export interface Room {
  readonly id: number;
  readonly name: string;
  readonly floor: string | null;
  readonly campus: string | null;
  readonly color: string | null;
  readonly coordinates: { readonly lat: number; readonly lng: number } | null;
}

export interface ScheduleEvent {
  readonly id: number;
  readonly title: string;
  readonly kind: EventKind;
  readonly kindLabel: string;
  readonly modality: string | null;
  readonly start: IsoDateTime;
  readonly end: IsoDateTime;
  readonly rooms: Room[];
  readonly teacher: string | null;
  readonly courseId: number | null;
  readonly semester: string | null;
  readonly group: string | null;
  readonly comment: string | null;
}

// ---------- Scolarité ----------

export interface Semester {
  readonly id: number;
  readonly name: string;
}

export interface Course {
  readonly id: number;
  readonly name: string;
  readonly teacher: string | null;
  readonly teacherId: number | null;
  readonly semester: Semester;
  readonly year: number;
  readonly group: string | null;
  readonly studentCount: number | null;
  readonly coefficient: number | null;
  readonly ects: number | null;
  readonly hasDocuments: boolean;
  readonly hasGrades: boolean;
}

export interface CourseDetail {
  readonly id: number;
  readonly name: string;
  readonly teacher: string | null;
  readonly teacherId: number | null;
  readonly promotion: string | null;
  readonly semester: string | null;
  readonly year: number;
  readonly studentCount: number | null;
}

export interface CourseGrade {
  readonly courseId: number;
  readonly course: string;
  readonly semester: Semester;
  readonly year: number;
  readonly teacher: string | null;
  readonly coefficient: number | null;
  readonly ects: number | null;
  readonly continuousAssessment: number[];
  readonly continuousAverage: number | null;
  readonly exam: number | null;
  readonly average: number | null;
  readonly bonus: number;
  readonly letter: string | null;
  readonly absences: number;
  readonly lates: number;
}

export interface SemesterGradeSummary {
  readonly semester: Semester;
  readonly average: number | null;
  readonly gradedCourses: number;
  readonly totalCourses: number;
  readonly ects: number;
  readonly absences: number;
  readonly lates: number;
}

export interface GradeReport {
  readonly year: number;
  readonly average: number | null;
  readonly semesters: SemesterGradeSummary[];
  readonly courses: CourseGrade[];
}

export interface Absence {
  readonly date: IsoDateTime;
  readonly course: string;
  readonly justified: boolean;
  readonly semester: Semester;
  readonly year: number;
}

export interface AbsenceReport {
  readonly year: number;
  readonly total: number;
  readonly justified: number;
  readonly unjustified: number;
  readonly lates: number;
  readonly bySemester: { readonly semester: Semester; readonly total: number; readonly unjustified: number }[];
  readonly items: Absence[];
}

// ---------- Projets ----------

export interface ProjectFile {
  readonly id: number;
  readonly title: string;
  readonly fileName: string;
  readonly createdAt: IsoDateTime | null;
}

export interface StepSubmission {
  readonly id: number;
  readonly name: string;
  readonly description: string | null;
  readonly fileType: string | null;
  readonly sizeBytes: number | null;
  readonly uploadedAt: IsoDateTime | null;
  readonly groupId: number | null;
  readonly userId: number | null;
  readonly role: string | null;
}

export interface ProjectStep {
  readonly id: number;
  readonly number: number;
  readonly type: string;
  readonly description: string | null;
  readonly deadline: IsoDateTime | null;
  readonly submissions: StepSubmission[];
}

export interface GroupMember {
  readonly id: number;
  readonly firstName: string;
  readonly lastName: string;
  readonly className: string | null;
}

export interface ProjectGroup {
  readonly id: number;
  readonly name: string;
  readonly presentationDate: IsoDateTime | null;
  readonly subjectValidated: boolean;
  readonly teacherComment: string | null;
  readonly members: GroupMember[];
}

export interface ProjectLog {
  readonly id: number;
  readonly author: string;
  readonly role: string | null;
  readonly description: string;
  readonly action: string | null;
  readonly date: IsoDateTime | null;
  readonly groupId: number | null;
}

export interface Project {
  readonly id: number;
  readonly name: string;
  readonly course: string;
  readonly courseId: number | null;
  readonly author: string | null;
  readonly year: number;
  readonly semesterId: number | null;
  readonly isDraft: boolean;
  readonly createdAt: IsoDateTime | null;
  readonly updatedAt: IsoDateTime | null;
  readonly format: {
    readonly subject: string | null;
    readonly grouping: string | null;
    readonly groupSize: { readonly min: number | null; readonly max: number | null };
    readonly presentation: string | null;
    readonly presentationDetails: string | null;
    readonly presentationMinutes: number | null;
    readonly hearing: string | null;
    readonly personalWorkHours: number | null;
  };
  readonly content: {
    readonly teachingGoals: string | null;
    readonly detailedPlan: string | null;
    readonly references: string | null;
    readonly tools: string | null;
  };
  readonly steps: ProjectStep[];
  readonly files: ProjectFile[];
  readonly groups: ProjectGroup[];
  readonly logs: ProjectLog[];
}

export interface Deadline {
  readonly projectId: number;
  readonly projectName: string;
  readonly course: string;
  readonly stepId: number;
  readonly stepNumber: number;
  readonly type: string;
  readonly description: string | null;
  readonly deadline: IsoDateTime | null;
  readonly groupId: number | null;
}

// ---------- Vie étudiante ----------

export interface NewsArticle {
  readonly id: number;
  readonly title: string;
  readonly author: string | null;
  readonly summary: string | null;
  readonly html: string | null;
  readonly publishedAt: IsoDateTime | null;
  readonly updatedAt: IsoDateTime | null;
  readonly imageUrl: string | null;
}

export interface Banner {
  readonly id: number;
  readonly title: string;
  readonly description: string | null;
  readonly author: string | null;
  readonly imageUrl: string | null;
  readonly url: string | null;
  readonly order: number;
  readonly start: IsoDateTime | null;
  readonly end: IsoDateTime | null;
}

export interface Partner {
  readonly id: number;
  readonly name: string;
  readonly imageUrl: string | null;
  readonly url: string | null;
  readonly html: string | null;
}

// ---------- Agrégats ----------

export interface Dashboard {
  readonly profile: Profile | null;
  readonly year: number | null;
  readonly today: ScheduleEvent[];
  readonly upcoming: ScheduleEvent[];
  readonly deadlines: Deadline[];
  readonly banners: Banner[];
  readonly stats: {
    readonly average: number | null;
    readonly unjustifiedAbsences: number | null;
    readonly lates: number | null;
  };
  readonly warnings: string[];
}
