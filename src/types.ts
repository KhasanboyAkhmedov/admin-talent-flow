export type Role = 'USER' | 'ADMIN' | 'SUPERADMIN';

export interface AuthUser {
  name: string;
  surname: string;
  username: string;
  userRole: Role;
  age?: number;
  email?: string;
}

export interface LoginResponse {
  access_token: string;
  user: AuthUser;
}

export interface DashboardSummary {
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

export interface StudentStats {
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

export interface StudentStatsResponse {
  items: StudentStats[];
  total: number;
  offset: number;
  limit: number;
}

export interface AdminUser {
  id: string;
  username: string;
  role: Role;
  name: string;
  surname: string;
  age: number;
  email?: string | null;
  company_id?: string | null;
  group_name?: string | null;
}

export interface CreatedUser {
  id: string;
  username: string;
  password?: string | null;
  email?: string | null;
  group_name?: string | null;
  assigned_practice_id?: string | null;
  invitation_sent?: boolean;
  invitation_error?: string | null;
  already_existed?: boolean;
}

export interface BulkUserCreateResponse {
  created: CreatedUser[];
  existing: CreatedUser[];
  failed: Array<Record<string, unknown>>;
  created_count: number;
  existing_count: number;
  failed_count: number;
}

export interface Company {
  id: string;
  name: string;
  phone_number?: string | null;
  INN?: string | null;
  email?: string | null;
}

export interface Vacancy {
  id: string;
  job_name: string;
  job_description: string;
  tag: string;
  start_date: string;
  end_date: string;
  company_id?: string | null;
  candidate_count?: number;
  is_available?: boolean;
}

export interface Candidate {
  id: string;
  user_id: string;
  vacancy_id?: string | null;
  full_name: string;
  status: string;
  resume_loc: string;
  ai_score: number;
  created_at?: string | null;
  education?: string | null;
  experience?: string | null;
  skills?: string | null;
}

export interface QuestionOption {
  id?: string;
  text: string;
}

export interface QuestionSummary {
  id: string;
  text: string;
  category?: string | null;
  points: number;
  difficulty_level: number;
}

export interface Question extends QuestionSummary {
  options: Array<{ id: string; text: string }>;
  correct_answer: string;
}

export interface QuestionHistory {
  id: string;
  question_id: string;
  old_difficulty?: number | null;
  new_difficulty?: number | null;
  change_reason?: string | null;
  changed_at: string;
  changed_by?: string | null;
}

export interface Practice {
  practice_id: string;
  title: string;
  description?: string | null;
  duration_minutes: number;
  deadline: string;
  question_ids: string[];
  tags: string[];
  is_valid: boolean;
  created_at: string;
}

export interface PracticeAssignment {
  assignment_id: string;
  practice_id: string;
  user_id: string;
  assigned_at: string;
  is_completed: boolean;
  completed_at?: string | null;
}

export interface AssignmentResult {
  added: number;
  removed: number;
  skipped_existing: number;
  invitation_sent: number;
  invitation_failed: number;
  invitation_errors: string[];
}

export interface InvitationResult {
  targeted: number;
  sent: number;
  failed: number;
  errors: string[];
}

export interface TestSession {
  session_id: string;
  practice_id: string;
  user_id: string;
  overall_points: number;
  is_finished: boolean;
  started_time: string;
}

export interface UserAnswer {
  id: string;
  session_id?: string | null;
  question_id?: string | null;
  user_answer?: string | null;
  is_correct?: boolean | null;
  points_awarded?: number | null;
  time_spent?: number | null;
}

export interface ApiErrorPayload {
  detail?: unknown;
  message?: string;
  error?: string;
}
