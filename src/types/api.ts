// TalentFlow API types — derived from the OpenAPI spec.

export type Role = 'USER' | 'ADMIN' | 'SUPERADMIN';

// ---------- Auth / Profile ----------

export interface LoginResponse {
  access_token: string;
  token_type: string;
  user?: UserProfileOut;
}

export interface UserProfileOut {
  /**
   * Newer backends include the user ID so the admin panel can call
   * `/admin/users/{id}` from the profile page. Older deployments may
   * omit it — the client falls back to a fan-out search by username.
   */
  id?: string;
  name: string;
  surname: string;
  username: string;
  age?: number;
  email?: string;
  role?: Role;
  /** Legacy alias seen on some older deployments. */
  userRole?: Role;
  group_name?: string;
  avatar_url?: string;
  company_id?: string;
  company?: CompanyRef;
}

export interface UserProfileMeUpdate {
  name?: string;
  surname?: string;
  age?: number;
  email?: string;
}

export interface UserProfileMePasswordUpdate {
  current_password: string;
  new_password: string;
}

// ---------- Pagination ----------

export interface OffsetPaged<T> {
  items: T[];
  total: number;
  offset: number;
  limit: number;
}

export interface PagePaged<T> {
  items: T[];
  total: number;
  page: number;
  size: number;
  totalPages?: number;
}

// ---------- References ----------

export interface CompanyRef {
  id: string;
  name: string;
}

export interface UserRef {
  id: string;
  username: string;
  full_name?: string;
  name?: string;
  surname?: string;
  email?: string;
}

export interface VacancyRef {
  id: string;
  job_name: string;
}

// ---------- Dashboard ----------

export interface AdminDashboardSummary {
  total_users: number;
  total_candidates: number;
  total_vacancies: number;
  active_vacancies: number;
  total_practices: number;
  active_practices: number;
  total_questions: number;
  active_test_sessions: number;
  completed_test_sessions: number;
  average_test_score: number;
}

export interface AdminActivityItem {
  id?: string;
  type: string;
  user_id?: string;
  username?: string;
  user_full_name?: string;
  practice_id?: string;
  practice_title?: string;
  score?: number;
  timestamp?: string;
  created_at?: string;
  message?: string;
}

export interface AdminActivityResponse {
  items: AdminActivityItem[];
}

export interface AdminStudentStats {
  id: string;
  username: string;
  name: string;
  surname: string;
  email?: string | null;
  group_name?: string | null;
  assigned_tests: number;
  completed_assignments: number;
  pending_assignments: number;
  active_sessions: number;
  completed_sessions: number;
  average_score: number;
  last_activity_at?: string | null;
}

export type AdminStudentStatsResponse = OffsetPaged<AdminStudentStats>;

// ---------- Users ----------

export interface AdminUserOut {
  id: string;
  username: string;
  role: Role;
  name: string;
  surname: string;
  age: number;
  email?: string;
  company_id?: string;
  company?: CompanyRef;
  group_name?: string;
  full_name?: string;
}

export interface AdminUserDetail extends AdminUserOut {
  assigned_practices?: number;
  completed_practices?: number;
  total_sessions?: number;
  average_score?: number;
  last_activity_at?: string | null;
}

export interface AdminUserCreate {
  username?: string;
  password?: string;
  name: string;
  surname: string;
  email: string;
  age?: number;
  role?: Role;
  company_id?: string | null;
  group_name?: string | null;
  send_invitation?: boolean;
  invitation_url?: string;
}

export interface AdminUserUpdate {
  name?: string;
  surname?: string;
  email?: string;
  age?: number;
  role?: Role;
  company_id?: string | null;
  group_name?: string | null;
  password?: string;
}

export interface AdminUserCreatedOut extends AdminUserOut {
  password?: string;
  invitation_sent?: boolean;
  invitation_error?: string | null;
}

export interface AdminBulkUserCreate {
  users: AdminUserCreate[];
  default_role?: Role;
  default_group?: string | null;
  default_company_id?: string | null;
  send_invitation?: boolean;
  invitation_url?: string;
}

export interface AdminBulkUserCreateResponse {
  created: AdminUserCreatedOut[];
  existing: AdminUserCreatedOut[];
  failed: Array<{ input?: Record<string, unknown>; error?: string }>;
  created_count: number;
  existing_count: number;
  failed_count: number;
}

export type AdminPagedUsers = OffsetPaged<AdminUserOut>;
export type AdminUserSearchResponse = OffsetPaged<AdminUserOut>;

export interface AdminUserPasswordReset {
  new_password?: string;
  send_invitation?: boolean;
  invitation_url?: string;
}

export interface AdminUserPasswordResetResult {
  user_id: string;
  username: string;
  new_password?: string;
  invitation_sent?: boolean;
  invitation_error?: string | null;
}

export interface AdminDeleteResult {
  id: string;
  deleted: boolean;
  forced?: boolean;
  cascaded?: Record<string, number>;
  conflict?: string;
}

// ---------- Companies ----------

export interface CompanyOut {
  id: string;
  name: string;
  phone_number?: string | null;
  INN?: string | null;
  email?: string | null;
  user_count?: number;
  vacancy_count?: number;
  candidate_count?: number;
}

export interface CompanyDetail extends CompanyOut {
  created_at?: string;
}

export interface CompanyCreate {
  name: string;
  phone_number?: string;
  INN?: string;
  email?: string;
}

export type CompanyUpdate = Partial<CompanyCreate>;

export type AdminPagedCompanies = OffsetPaged<CompanyOut>;

// ---------- Vacancies ----------

export type VacancyStatus = 'Open' | 'Upcoming' | 'Expired' | 'Closed';

export interface AdminVacancyOut {
  id: string;
  job_name: string;
  job_description: string;
  tag: string;
  start_date: string;
  end_date: string;
  company_id?: string;
  company?: CompanyRef;
  candidate_count?: number;
  is_available?: boolean;
  status?: VacancyStatus;
  /**
   * Practice linked to this vacancy. Confirming an applicant assigns this
   * practice as their test. Requires backend support (see MIGRATIONS.sql:
   * `created_vacancies.practice_id`). Until the backend exposes it, the
   * Confirm flow prompts HR to pick a practice manually.
   */
  practice_id?: string | null;
}

export interface AdminVacancyDetail extends AdminVacancyOut {
  candidate_status_breakdown?: Record<string, number>;
}

export interface AdminVacancyCreate {
  job_name: string;
  job_description: string;
  tag: string;
  start_date: string;
  end_date: string;
  company_id?: string | null;
  is_available?: boolean;
  practice_id?: string | null;
}

export type AdminVacancyUpdate = Partial<AdminVacancyCreate>;

export type AdminPagedVacancies = OffsetPaged<AdminVacancyOut>;

// ---------- Candidates ----------

export interface AdminCandidateOut {
  id: string;
  user_id: string;
  user?: UserRef;
  vacancy_id?: string;
  vacancy?: VacancyRef;
  company?: CompanyRef;
  full_name: string;
  status: string;
  resume_loc: string;
  ai_score: number;
  created_at?: string;
  education?: string;
  experience?: string;
  skills?: string;
}

export interface AdminCandidateCreate {
  user_id: string;
  vacancy_id?: string;
  full_name: string;
  status?: string;
  resume_loc?: string;
  ai_score?: number;
  education?: string;
  experience?: string;
  skills?: string;
}

export type AdminCandidateUpdate = Partial<AdminCandidateCreate>;

export type AdminPagedCandidates = OffsetPaged<AdminCandidateOut>;

// ---------- Questions ----------

export interface QuestionOption {
  id: string;
  text: string;
}

export interface QuestionOut {
  id: string;
  text: string;
  options: QuestionOption[];
  correct_answer: string;
  difficulty_level: number;
  category?: string;
  points: number;
}

export interface QuestionCreate {
  text: string;
  options: Array<{ id?: string; text: string }>;
  correct_answer?: string;
  correct_option_index?: number;
  difficulty_level?: number;
  category?: string;
  points?: number;
}

export type QuestionUpdate = Partial<QuestionCreate>;

export type AdminPagedQuestions = OffsetPaged<QuestionOut>;

export interface AdminQuestionDifficultyResult {
  id: string;
  old_difficulty: number;
  new_difficulty: number;
  change_reason?: string;
  changed_at: string;
}

export interface AdminQuestionHistoryItem {
  id: string;
  question_id: string;
  old_difficulty?: number | null;
  new_difficulty?: number | null;
  change_reason?: string | null;
  changed_at: string;
  changed_by?: string | null;
}

export type AdminPagedQuestionHistory = OffsetPaged<AdminQuestionHistoryItem>;

// ---------- Practices ----------

export interface PracticeOut {
  practice_id: string;
  title: string;
  description?: string;
  duration_minutes: number;
  deadline: string;
  question_ids: string[];
  tags: string[];
  is_valid: boolean;
  created_at: string;
  question_count?: number;
  assignment_count?: number;
  completed_count?: number;
}

export interface PracticeDetail extends PracticeOut {
  invited_count?: number;
  average_score?: number;
}

export interface PracticeCreate {
  title: string;
  description?: string;
  duration_minutes: number;
  deadline: string;
  question_ids: string[];
  tags?: string[];
  is_valid?: boolean;
}

export type PracticeUpdate = Partial<PracticeCreate>;

export type AdminPagedPractices = OffsetPaged<PracticeOut>;

export interface PracticeAssignmentOut {
  assignment_id: string;
  practice_id: string;
  user_id: string;
  user?: UserRef;
  assigned_at: string;
  is_completed: boolean;
  completed_at?: string | null;
  score?: number | null;
}

export type AdminPagedAssignments = OffsetPaged<PracticeAssignmentOut>;

export interface AdvancedAssignmentUpdate {
  add_user_ids: string[];
  add_groups: string[];
  remove_user_ids: string[];
  remove_groups: string[];
  send_invitation?: boolean;
  invitation_url?: string;
}

export interface PracticeAssignmentResult {
  added: number;
  removed: number;
  skipped_existing: number;
  invitation_sent: number;
  invitation_failed: number;
  invitation_errors: string[];
}

export interface PracticeInvitationRequest {
  user_ids?: string[];
  groups?: string[];
  message?: string;
  invitation_url?: string;
}

export interface PracticeInvitationResult {
  targeted: number;
  sent: number;
  failed: number;
  errors: string[];
}

// ---------- Test Sessions ----------

export interface AdminTestSessionOut {
  session_id: string;
  practice_id: string;
  practice_title?: string;
  user_id: string;
  user?: UserRef;
  overall_points: number;
  score_percentage?: number;
  is_finished: boolean;
  started_time: string;
  finished_time?: string | null;
  device_fingerprint?: string | null;
  events_count?: number;
  answers_count?: number;
}

export type AdminPagedTestSessions = OffsetPaged<AdminTestSessionOut>;

export interface AdminAnswerOut {
  id: string;
  session_id: string;
  question_id: string;
  question_text?: string;
  user_answer?: string;
  correct_answer?: string;
  is_correct?: boolean;
  points_awarded?: number;
  time_spent?: number;
}

export type AdminPagedAnswers = OffsetPaged<AdminAnswerOut>;

export interface SessionEventOut {
  id: string;
  session_id: string;
  event_type: string;
  severity: 'info' | 'warn' | 'critical';
  payload?: Record<string, unknown>;
  created_at: string;
}

// ---------- Groups ----------

export interface AdminGroupStats {
  group_name: string;
  user_count: number;
}

export interface AdminGroupStatsResponse {
  items: AdminGroupStats[];
  total: number;
}

// ---------- API error ----------

export interface ApiErrorPayload {
  detail?: unknown;
  message?: string;
  error?: string;
}
