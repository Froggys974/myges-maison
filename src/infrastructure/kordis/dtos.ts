// Formats bruts renvoyés par l'API Kordis (observés, non documentés officiellement).
// Tous les champs sont considérés optionnels/nullable : on ne fait pas confiance au distant.

export interface KordisEnvelope<T> {
  response_code?: number;
  version?: string;
  result: T;
}

export interface HalLink { rel?: string; href?: string }
type Links = HalLink[] | { photo?: { href?: string } } | undefined;

export interface ProfileDto {
  uid: number; student_id?: string; civility?: string | null; firstname?: string; name?: string;
  birthday?: number | null; birthplace?: string | null; nationality?: string | null;
  address1?: string | null; address2?: string | null; city?: string | null; zipcode?: string | null; country?: string | null;
  telephone?: string | null; mobile?: string | null; email?: string | null; personal_mail?: string | null;
  _links?: Links; links?: Links;
}

export interface SchoolDto { puid: number; name?: string; description?: string }

export interface RoomDto {
  room_id: number; name?: string; floor?: string | null; campus?: string | null; color?: string | null;
  latitude?: string | null; longitude?: string | null;
}

export interface DisciplineDto {
  name?: string; teacher?: string | null; trimester?: string | null; rc_id?: number | null;
  student_group_name?: string | null; coef?: number | string | null; ects?: number | string | null;
}

export interface AgendaDto {
  reservation_id: number; name?: string; type?: string | null; modality?: string | null;
  start_date: number; end_date: number; rooms?: RoomDto[] | null; teacher?: string | null;
  discipline?: DisciplineDto | null; comment?: string | null; state?: string | null;
}

export interface GradeDto {
  rc_id: number; course?: string; trimester?: number; trimester_name?: string; year?: number;
  teacher_civility?: string | null; teacher_first_name?: string | null; teacher_last_name?: string | null;
  coef?: string | number | null; ects?: string | number | null; grades?: number[] | null;
  ccaverage?: number | null; exam?: number | null; average?: number | null; bonus?: number | null;
  letter_mark?: string | null; absences?: number | null; lates?: number | null;
}

export interface AbsenceDto {
  date: number; course_name?: string; justified?: boolean; trimester?: number; trimester_name?: string; year?: number;
}

export interface CourseDto {
  rc_id: number; name?: string; teacher?: string | null; teacher_id?: number | null; trimester?: string;
  trimester_id?: number; year?: number; student_group_name?: string | null; nb_students?: number | null;
  coef?: number | string | null; ects?: number | string | null; has_documents?: boolean | null; has_grades?: boolean | null;
}

export interface CourseDetailDto {
  rc_id: number; name?: string; teacher?: string | null; teacher_id?: number | null; promotion?: string | null;
  trimester?: string | null; year?: number; nb_students?: number | null;
}

export interface PersonDto { uid: number; firstname?: string; lastname?: string; email?: string | null; links?: Links }

export interface ClassDto { puid: number; name?: string; description?: string; promotion?: string; school?: string; year?: number }

export interface ProjectStepFileDto {
  psf_id: number; psf_name?: string; psf_desc?: string | null; psf_file_type?: string | null; psf_file_size?: number | null;
  psf_begin_upload?: number | null; pgr_id?: number | null; u_id?: number | null; psf_role_user?: string | null;
}

export interface ProjectStepDto {
  psp_id: number; psp_number?: number; psp_type?: string; psp_desc?: string | null; psp_limit_date?: number | null;
  files?: ProjectStepFileDto[] | null;
}

export interface ProjectFileDto { pf_id: number; pf_title?: string; pf_file?: string; pf_crea_date?: number | null }

export interface ProjectGroupDto {
  project_group_id: number; group_name?: string; date_presentation?: number | null; subject_validated?: boolean | null;
  teacher_comment?: string | null;
  project_group_students?: { u_id: number; firstname?: string; name?: string; classe?: string | null }[] | null;
}

export interface ProjectLogDto {
  pgl_id: number; pgl_author?: string; pgl_role_user?: string | null; pgl_describe?: string; pgl_type_action?: string | null;
  pgl_date?: number | null; pgr_id?: number | null;
}

export interface ProjectDto {
  project_id: number; name?: string; course_name?: string; rc_id?: number | null; author?: string | null;
  year?: number; trimester_id?: number | null; is_draft?: boolean | null;
  project_create_date?: number | null; update_date?: number | null;
  project_type_subject?: string | null; project_type_group?: string | null;
  project_min_student_group?: number | null; project_max_student_group?: number | null;
  project_type_presentation?: string | null; project_type_presentation_details?: string | null;
  project_presentation_duration?: number | null; project_hearing_presentation?: string | null;
  project_personal_work?: number | null; project_teaching_goals?: string | null; project_detail_plan?: string | null;
  project_ref_books?: string | null; project_computing_tools?: string | null;
  steps?: ProjectStepDto[] | null; project_files?: ProjectFileDto[] | null;
  groups?: ProjectGroupDto[] | null; project_group_logs?: ProjectLogDto[] | null;
}

export interface NextStepDto {
  pro_id: number; pro_name?: string; course_name?: string; psp_id: number; psp_number?: number; psp_type?: string;
  psp_desc?: string | null; psp_limit_date?: number | null; group_id?: number | null;
}

export interface NewsDto {
  ne_id: number; title?: string; author?: string | null; summary?: string | null; html?: string | null;
  date?: number | null; update_date?: number | null; links?: Links;
}

export interface SpringPage<T> { content?: T[]; number?: number; size?: number; total_elements?: number; total_pages?: number }

export interface BannerDto {
  ba_id: number; title?: string; description?: string | null; author?: string | null; image?: string | null;
  url?: string | null; display_order?: number | null; begin_date?: number | null; end_date?: number | null;
}

export interface PartnerDto { partner_id: number; name?: string; medium_image_url?: string | null; small_image_url?: string | null; link?: string | null; content?: string | null }
