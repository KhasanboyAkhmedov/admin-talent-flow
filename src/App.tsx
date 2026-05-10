import { FormEvent, ReactNode, useCallback, useEffect, useMemo, useState } from 'react';
import {
  ApiError,
  apiRequest,
  clearAuth,
  login,
  queryString,
  readStoredAuth,
  storeAuth,
  studentTestBaseUrl,
} from './api';
import type {
  AdminUser,
  AssignmentResult,
  AuthUser,
  BulkUserCreateResponse,
  Candidate,
  Company,
  CreatedUser,
  DashboardSummary,
  InvitationResult,
  Practice,
  PracticeAssignment,
  Question,
  QuestionHistory,
  QuestionSummary,
  Role,
  StudentStats,
  StudentStatsResponse,
  TestSession,
  UserAnswer,
  Vacancy,
} from './types';

type Page =
  | 'dashboard'
  | 'students'
  | 'users'
  | 'vacancies'
  | 'candidates'
  | 'questions'
  | 'practices'
  | 'sessions';

type ModalName =
  | 'createUser'
  | 'bulkUsers'
  | 'createVacancy'
  | 'createQuestion'
  | 'createPractice'
  | 'assignPractice'
  | 'questionDetail'
  | 'sessionAnswers'
  | null;

interface AuthState {
  token: string;
  user: AuthUser;
}

interface Notice {
  type: 'success' | 'error';
  message: string;
}

const navItems: Array<{ page: Page; label: string; description: string }> = [
  { page: 'dashboard', label: 'Dashboard', description: 'Operational overview' },
  { page: 'students', label: 'Students', description: 'Progress and invitations' },
  { page: 'users', label: 'Users', description: 'Accounts and roles' },
  { page: 'vacancies', label: 'Vacancies', description: 'Openings and hiring' },
  { page: 'candidates', label: 'Candidates', description: 'Pipeline decisions' },
  { page: 'questions', label: 'Questions', description: 'Assessment bank' },
  { page: 'practices', label: 'Assessments', description: 'Build and assign tests' },
  { page: 'sessions', label: 'Sessions', description: 'Scores and answers' },
];

const pageCopy: Record<Page, { title: string; subtitle: string }> = {
  dashboard: {
    title: 'Admin Dashboard',
    subtitle: 'Monitor hiring activity, testing coverage, and student progress from one control surface.',
  },
  students: {
    title: 'Student Progress',
    subtitle: 'Track assignments, completion, active sessions, and group performance.',
  },
  users: {
    title: 'User Accounts',
    subtitle: 'Create student accounts, generate credentials, and manage company-scoped users.',
  },
  vacancies: {
    title: 'Vacancies',
    subtitle: 'Create and manage job openings connected to the candidate pipeline.',
  },
  candidates: {
    title: 'Candidates',
    subtitle: 'Review candidate status, AI scores, resumes, education, experience, and skills.',
  },
  questions: {
    title: 'Question Bank',
    subtitle: 'Create deterministic multiple-choice questions with weighted points and adaptive difficulty.',
  },
  practices: {
    title: 'Assessments',
    subtitle: 'Assemble questions into timed assessments, assign users or groups, and send invitations.',
  },
  sessions: {
    title: 'Test Sessions',
    subtitle: 'Audit session status, scores, answers, and time spent per question.',
  },
};

const emptySummary: DashboardSummary = {
  total_users: 0,
  total_candidates: 0,
  total_vacancies: 0,
  active_vacancies: 0,
  total_practices: 0,
  active_practices: 0,
  total_questions: 0,
  active_test_sessions: 0,
  completed_test_sessions: 0,
  average_test_score: 0,
};

const today = () => new Date().toISOString().slice(0, 10);
const tomorrowDateTime = () => {
  const date = new Date();
  date.setDate(date.getDate() + 7);
  date.setHours(23, 59, 0, 0);
  return date.toISOString().slice(0, 16);
};

const formatDate = (value?: string | null) => {
  if (!value) return 'Not set';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Invalid date';
  return date.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
};

const formatDateTime = (value?: string | null) => {
  if (!value) return 'Not recorded';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Invalid date';
  return date.toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

const asString = (value: FormDataEntryValue | null) => (typeof value === 'string' ? value.trim() : '');
const asNumber = (value: FormDataEntryValue | null, fallback = 0) => {
  const parsed = Number(asString(value));
  return Number.isFinite(parsed) ? parsed : fallback;
};
const csv = (value: string) => value.split(',').map((item) => item.trim()).filter(Boolean);

const isAdminRole = (role?: string): role is 'ADMIN' | 'SUPERADMIN' => role === 'ADMIN' || role === 'SUPERADMIN';

function useHashPage() {
  const getPage = () => {
    const current = window.location.hash.replace(/^#\/?/, '') as Page;
    return navItems.some((item) => item.page === current) ? current : 'dashboard';
  };

  const [page, setPage] = useState<Page>(getPage);

  useEffect(() => {
    const onHashChange = () => setPage(getPage());
    window.addEventListener('hashchange', onHashChange);
    if (!window.location.hash) window.history.replaceState(null, '', '#dashboard');
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const navigate = (next: Page) => {
    window.location.hash = next;
    setPage(next);
  };

  return [page, navigate] as const;
}

function useLoad<T>(loader: () => Promise<T>, deps: unknown[]) {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [version, setVersion] = useState(0);

  const refresh = useCallback(() => setVersion((current) => current + 1), []);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    loader()
      .then((value) => {
        if (!cancelled) setData(value);
      })
      .catch((err: unknown) => {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Request failed.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [...deps, version]);

  return { data, loading, error, refresh };
}

function Panel({ title, description, action, children }: { title: string; description?: string; action?: ReactNode; children: ReactNode }) {
  return (
    <section className="panel">
      <div className="panel-header">
        <div>
          <h2 className="panel-title">{title}</h2>
          {description && <p className="panel-description">{description}</p>}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

function Modal({ title, children, onClose, wide = false }: { title: string; children: ReactNode; onClose: () => void; wide?: boolean }) {
  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={onClose}>
      <section className={`modal ${wide ? 'modal-wide' : ''}`} role="dialog" aria-modal="true" onMouseDown={(event) => event.stopPropagation()}>
        <div className="panel-header">
          <h2 className="panel-title">{title}</h2>
          <button className="btn btn-secondary" type="button" onClick={onClose} aria-label="Close">Close</button>
        </div>
        {children}
      </section>
    </div>
  );
}

function ErrorBox({ message }: { message?: string | null }) {
  if (!message) return null;
  return <div className="error">{message}</div>;
}

function NoticeBox({ notice, onClear }: { notice: Notice | null; onClear: () => void }) {
  if (!notice) return null;
  return (
    <div className={notice.type === 'success' ? 'success' : 'error'}>
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}>
        <span>{notice.message}</span>
        <button className="btn btn-secondary" type="button" onClick={onClear}>Dismiss</button>
      </div>
    </div>
  );
}

function Empty({ label }: { label: string }) {
  return <div className="empty">{label}</div>;
}

function StatusPill({ active, trueLabel = 'Active', falseLabel = 'Inactive' }: { active: boolean; trueLabel?: string; falseLabel?: string }) {
  return <span className={`pill ${active ? 'pill-green' : 'pill-gray'}`}>{active ? trueLabel : falseLabel}</span>;
}

function LoginPage({ onLogin }: { onLogin: (auth: AuthState) => void }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setLoading(true);
    const form = new FormData(event.currentTarget);

    try {
      const response = await login(asString(form.get('username')), asString(form.get('password')));
      const role = String(response.user.userRole) as Role;
      if (!isAdminRole(role)) {
        clearAuth();
        setError('This account is not allowed to access the admin panel.');
        return;
      }
      storeAuth(response.access_token, { ...response.user, userRole: role });
      onLogin({ token: response.access_token, user: { ...response.user, userRole: role } });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="login-page">
      <section className="login-panel">
        <div className="login-mark">TF</div>
        <p className="eyebrow">Admin access</p>
        <h1 className="page-title">TalentFlow Control</h1>
        <p className="page-subtitle">Sign in with an ADMIN or SUPERADMIN username from the backend.</p>
        <form className="grid" style={{ marginTop: 24 }} onSubmit={submit}>
          <ErrorBox message={error} />
          <div className="field">
            <label htmlFor="username">Username</label>
            <input id="username" name="username" className="input" autoComplete="username" required />
          </div>
          <div className="field">
            <label htmlFor="password">Password</label>
            <input id="password" name="password" type="password" className="input" autoComplete="current-password" required />
          </div>
          <button className="btn btn-primary" type="submit" disabled={loading}>{loading ? 'Signing in...' : 'Sign in'}</button>
        </form>
      </section>
    </main>
  );
}

function Shell({ auth, page, navigate, onLogout, children }: { auth: AuthState; page: Page; navigate: (page: Page) => void; onLogout: () => void; children: ReactNode }) {
  const copy = pageCopy[page];
  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark">TF</div>
          <div>
            <div className="brand-title">TalentFlow Admin</div>
            <div className="brand-subtitle">Assessment operations</div>
          </div>
        </div>
        <nav className="nav" aria-label="Admin navigation">
          {navItems.map((item) => (
            <button key={item.page} className={`nav-button ${page === item.page ? 'active' : ''}`} type="button" onClick={() => navigate(item.page)}>
              {item.label}
            </button>
          ))}
        </nav>
        <div className="sidebar-footer">
          <div className="user-chip">
            {auth.user.name} {auth.user.surname}
            <span>{auth.user.username} · {auth.user.userRole}</span>
          </div>
          <button className="btn btn-secondary" type="button" onClick={onLogout}>Log out</button>
        </div>
      </aside>
      <main className="main">
        <header className="topbar">
          <div>
            <p className="eyebrow">{navItems.find((item) => item.page === page)?.description}</p>
            <h1 className="page-title">{copy.title}</h1>
            <p className="page-subtitle">{copy.subtitle}</p>
          </div>
        </header>
        {children}
      </main>
    </div>
  );
}

function DashboardPage({ openPage }: { openPage: (page: Page) => void }) {
  const summary = useLoad(() => apiRequest<DashboardSummary>('/admin/dashboard/summary'), []);
  const students = useLoad(() => apiRequest<StudentStatsResponse>('/admin/dashboard/students?limit=8'), []);
  const sessions = useLoad(() => apiRequest<TestSession[]>('/admin/test-sessions?limit=8'), []);
  const data = summary.data ?? emptySummary;

  return (
    <div className="grid">
      <ErrorBox message={summary.error || students.error || sessions.error} />
      <div className="grid stats-grid">
        <Stat label="Users" value={data.total_users} note="All scoped accounts" />
        <Stat label="Assessments" value={`${data.active_practices}/${data.total_practices}`} note="Active / total" />
        <Stat label="Sessions" value={data.completed_test_sessions} note={`${data.active_test_sessions} active now`} />
        <Stat label="Avg. score" value={`${data.average_test_score}%`} note="Finished sessions" />
      </div>
      <div className="grid two-grid">
        <Panel title="Student Snapshot" description="Fast scan of current assessment progress." action={<button className="btn btn-secondary" type="button" onClick={() => openPage('students')}>Open Students</button>}>
          {students.loading ? <Empty label="Loading students..." /> : (
            <div className="table-wrap">
              <table className="table">
                <thead><tr><th>Student</th><th>Group</th><th>Pending</th><th>Completed</th><th>Average</th></tr></thead>
                <tbody>
                  {(students.data?.items ?? []).map((student) => (
                    <tr key={student.id}>
                      <td><div className="strong">{student.name} {student.surname}</div><div className="muted small">{student.username}</div></td>
                      <td>{student.group_name || 'No group'}</td>
                      <td>{student.pending_assignments}</td>
                      <td>{student.completed_sessions}</td>
                      <td><Score value={student.average_score} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Panel>
        <Panel title="Recent Sessions" description="Latest testing activity and session locks." action={<button className="btn btn-secondary" type="button" onClick={() => openPage('sessions')}>Open Sessions</button>}>
          <div className="list-stack">
            {(sessions.data ?? []).map((session) => (
              <div className="line-item" key={session.session_id}>
                <div className="strong">{session.is_finished ? 'Finished' : 'Active'} · {Math.round(session.overall_points)}%</div>
                <div className="muted small mono">{session.session_id}</div>
                <div className="muted small">{formatDateTime(session.started_time)}</div>
              </div>
            ))}
            {!sessions.loading && (sessions.data ?? []).length === 0 && <Empty label="No sessions found." />}
          </div>
        </Panel>
      </div>
    </div>
  );
}

function Stat({ label, value, note }: { label: string; value: string | number; note: string }) {
  return (
    <section className="stat-card">
      <div className="stat-label">{label}</div>
      <div className="stat-value">{value}</div>
      <div className="stat-note">{note}</div>
    </section>
  );
}

function Score({ value }: { value: number }) {
  const clamped = Math.max(0, Math.min(100, Math.round(value || 0)));
  return (
    <div style={{ minWidth: 110 }}>
      <div className="strong">{clamped}%</div>
      <div className="progress"><span style={{ width: `${clamped}%` }} /></div>
    </div>
  );
}

function StudentsPage({ openModal }: { openModal: (modal: ModalName) => void }) {
  const [search, setSearch] = useState('');
  const [group, setGroup] = useState('');
  const query = queryString({ search, group_name: group, limit: 100 });
  const students = useLoad(() => apiRequest<StudentStatsResponse>(`/admin/dashboard/students${query}`), [search, group]);

  return (
    <Panel
      title="Students"
      description="Create students in bulk, search groups, and identify unfinished assignments."
      action={<div className="toolbar"><button className="btn btn-primary" type="button" onClick={() => openModal('createUser')}>New Student</button><button className="btn btn-secondary" type="button" onClick={() => openModal('bulkUsers')}>Bulk Invite</button></div>}
    >
      <div className="toolbar">
        <input className="input" style={{ width: 260 }} placeholder="Search students" value={search} onChange={(event) => setSearch(event.target.value)} />
        <input className="input" style={{ width: 180 }} placeholder="Group" value={group} onChange={(event) => setGroup(event.target.value)} />
        <button className="btn btn-secondary" type="button" onClick={students.refresh}>Refresh</button>
      </div>
      <ErrorBox message={students.error} />
      {students.loading ? <Empty label="Loading students..." /> : (
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>Name</th><th>Contact</th><th>Group</th><th>Assignments</th><th>Sessions</th><th>Score</th><th>Last Activity</th></tr></thead>
            <tbody>
              {(students.data?.items ?? []).map((student) => (
                <tr key={student.id}>
                  <td><div className="strong">{student.name} {student.surname}</div><div className="mono muted">{student.username}</div></td>
                  <td>{student.email || 'No email'}</td>
                  <td>{student.group_name || 'No group'}</td>
                  <td>{student.pending_assignments} pending · {student.completed_assignments} done</td>
                  <td>{student.active_sessions} active · {student.completed_sessions} done</td>
                  <td><Score value={student.average_score} /></td>
                  <td>{formatDateTime(student.last_activity_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {(students.data?.items ?? []).length === 0 && <Empty label="No students match these filters." />}
        </div>
      )}
    </Panel>
  );
}

function UsersPage({ openModal }: { openModal: (modal: ModalName) => void }) {
  const [search, setSearch] = useState('');
  const [role, setRole] = useState('');
  const [group, setGroup] = useState('');
  const users = useLoad(() => apiRequest<AdminUser[]>(`/admin/users${queryString({ search, role, group_name: group, limit: 100 })}`), [search, role, group]);

  return (
    <Panel title="Users" description="Company-scoped account directory." action={<button className="btn btn-primary" type="button" onClick={() => openModal('createUser')}>Create User</button>}>
      <div className="toolbar">
        <input className="input" style={{ width: 260 }} placeholder="Search users" value={search} onChange={(event) => setSearch(event.target.value)} />
        <select className="select" style={{ width: 160 }} value={role} onChange={(event) => setRole(event.target.value)}>
          <option value="">All roles</option><option value="USER">USER</option><option value="ADMIN">ADMIN</option><option value="SUPERADMIN">SUPERADMIN</option>
        </select>
        <input className="input" style={{ width: 180 }} placeholder="Group" value={group} onChange={(event) => setGroup(event.target.value)} />
        <button className="btn btn-secondary" type="button" onClick={users.refresh}>Refresh</button>
      </div>
      <ErrorBox message={users.error} />
      {users.loading ? <Empty label="Loading users..." /> : (
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>User</th><th>Role</th><th>Email</th><th>Age</th><th>Group</th><th>Company</th></tr></thead>
            <tbody>
              {(users.data ?? []).map((user) => (
                <tr key={user.id}>
                  <td><div className="strong">{user.name} {user.surname}</div><div className="mono muted">{user.username}</div></td>
                  <td><span className="pill pill-blue">{user.role}</span></td>
                  <td>{user.email || 'No email'}</td>
                  <td>{user.age}</td>
                  <td>{user.group_name || 'No group'}</td>
                  <td className="mono muted">{user.company_id || 'Default scope'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Panel>
  );
}

function VacanciesPage({ openModal }: { openModal: (modal: ModalName) => void }) {
  const [search, setSearch] = useState('');
  const [available, setAvailable] = useState('');
  const vacancies = useLoad(() => apiRequest<Vacancy[]>(`/admin/vacancies${queryString({ search, is_available: available, limit: 100 })}`), [search, available]);

  return (
    <Panel title="Vacancies" description="Manage openings and whether candidates can be matched to them." action={<button className="btn btn-primary" type="button" onClick={() => openModal('createVacancy')}>Create Vacancy</button>}>
      <div className="toolbar">
        <input className="input" style={{ width: 260 }} placeholder="Search vacancies" value={search} onChange={(event) => setSearch(event.target.value)} />
        <select className="select" style={{ width: 170 }} value={available} onChange={(event) => setAvailable(event.target.value)}>
          <option value="">All statuses</option><option value="true">Available</option><option value="false">Closed</option>
        </select>
        <button className="btn btn-secondary" type="button" onClick={vacancies.refresh}>Refresh</button>
      </div>
      <ErrorBox message={vacancies.error} />
      <VacancyTable vacancies={vacancies.data ?? []} loading={vacancies.loading} refresh={vacancies.refresh} />
    </Panel>
  );
}

function VacancyTable({ vacancies, loading, refresh }: { vacancies: Vacancy[]; loading: boolean; refresh: () => void }) {
  const toggle = async (vacancy: Vacancy) => {
    await apiRequest<Vacancy>(`/admin/vacancies/${vacancy.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ is_available: !vacancy.is_available }),
    });
    refresh();
  };

  if (loading) return <Empty label="Loading vacancies..." />;
  return (
    <div className="table-wrap">
      <table className="table">
        <thead><tr><th>Vacancy</th><th>Tag</th><th>Dates</th><th>Candidates</th><th>Status</th><th>Action</th></tr></thead>
        <tbody>
          {vacancies.map((vacancy) => (
            <tr key={vacancy.id}>
              <td><div className="strong">{vacancy.job_name}</div><div className="muted small">{vacancy.job_description.slice(0, 140)}</div></td>
              <td>{vacancy.tag}</td>
              <td>{formatDate(vacancy.start_date)} – {formatDate(vacancy.end_date)}</td>
              <td>{vacancy.candidate_count ?? 0}</td>
              <td><StatusPill active={vacancy.is_available !== false} trueLabel="Available" falseLabel="Closed" /></td>
              <td><button className="btn btn-secondary" type="button" onClick={() => toggle(vacancy)}>{vacancy.is_available === false ? 'Reopen' : 'Close'}</button></td>
            </tr>
          ))}
        </tbody>
      </table>
      {vacancies.length === 0 && <Empty label="No vacancies found." />}
    </div>
  );
}

function CandidatesPage() {
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const candidates = useLoad(() => apiRequest<Candidate[]>(`/admin/candidates${queryString({ search, status, limit: 100 })}`), [search, status]);

  const updateStatus = async (candidateId: string, nextStatus: string) => {
    await apiRequest<Candidate>(`/admin/candidates/${candidateId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status: nextStatus }),
    });
    candidates.refresh();
  };

  return (
    <Panel title="Candidates" description="Move candidates through the hiring pipeline.">
      <div className="toolbar">
        <input className="input" style={{ width: 260 }} placeholder="Search candidates" value={search} onChange={(event) => setSearch(event.target.value)} />
        <select className="select" style={{ width: 180 }} value={status} onChange={(event) => setStatus(event.target.value)}>
          <option value="">All statuses</option><option value="Applied">Applied</option><option value="Testing">Testing</option><option value="Interview">Interview</option><option value="Rejected">Rejected</option><option value="Hired">Hired</option>
        </select>
      </div>
      <ErrorBox message={candidates.error} />
      {candidates.loading ? <Empty label="Loading candidates..." /> : (
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>Candidate</th><th>Status</th><th>AI Score</th><th>Skills</th><th>Education</th><th>Update</th></tr></thead>
            <tbody>
              {(candidates.data ?? []).map((candidate) => (
                <tr key={candidate.id}>
                  <td><div className="strong">{candidate.full_name}</div><div className="muted small">{formatDate(candidate.created_at)}</div></td>
                  <td><span className="pill pill-blue">{candidate.status}</span></td>
                  <td><Score value={candidate.ai_score} /></td>
                  <td>{candidate.skills || 'Not parsed'}</td>
                  <td>{candidate.education || 'Not parsed'}</td>
                  <td>
                    <select className="select" value={candidate.status} onChange={(event) => updateStatus(candidate.id, event.target.value)}>
                      <option value="Applied">Applied</option><option value="Testing">Testing</option><option value="Interview">Interview</option><option value="Rejected">Rejected</option><option value="Hired">Hired</option>
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Panel>
  );
}

function QuestionsPage({ openModal, setSelectedQuestion }: { openModal: (modal: ModalName) => void; setSelectedQuestion: (id: string) => void }) {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const questions = useLoad(() => apiRequest<QuestionSummary[]>(`/admin/questions${queryString({ search, category, limit: 200 })}`), [search, category]);

  return (
    <Panel title="Question Bank" description="Questions are stored with option UUIDs so answer checking stays deterministic." action={<button className="btn btn-primary" type="button" onClick={() => openModal('createQuestion')}>New Question</button>}>
      <div className="toolbar">
        <input className="input" style={{ width: 300 }} placeholder="Search questions" value={search} onChange={(event) => setSearch(event.target.value)} />
        <input className="input" style={{ width: 180 }} placeholder="Category" value={category} onChange={(event) => setCategory(event.target.value)} />
        <button className="btn btn-secondary" type="button" onClick={questions.refresh}>Refresh</button>
      </div>
      <ErrorBox message={questions.error} />
      {questions.loading ? <Empty label="Loading questions..." /> : (
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>Question</th><th>Category</th><th>Points</th><th>Difficulty</th><th>Action</th></tr></thead>
            <tbody>
              {(questions.data ?? []).map((question) => (
                <tr key={question.id}>
                  <td><div className="strong">{question.text}</div><div className="mono muted">{question.id}</div></td>
                  <td>{question.category || 'General'}</td>
                  <td>{question.points}</td>
                  <td><Score value={question.difficulty_level * 100} /></td>
                  <td><button className="btn btn-secondary" type="button" onClick={() => { setSelectedQuestion(question.id); openModal('questionDetail'); }}>Inspect</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Panel>
  );
}

function PracticesPage({ openModal, setSelectedPractice }: { openModal: (modal: ModalName) => void; setSelectedPractice: (id: string) => void }) {
  const [search, setSearch] = useState('');
  const [valid, setValid] = useState('');
  const practices = useLoad(() => apiRequest<Practice[]>(`/admin/practices${queryString({ search, is_valid: valid, limit: 100 })}`), [search, valid]);

  const toggle = async (practice: Practice) => {
    await apiRequest<Practice>(`/admin/practices/${practice.practice_id}`, {
      method: 'PATCH',
      body: JSON.stringify({ is_valid: !practice.is_valid }),
    });
    practices.refresh();
  };

  return (
    <Panel title="Assessments" description="Create timed tests, assign students or groups, and send invitations." action={<button className="btn btn-primary" type="button" onClick={() => openModal('createPractice')}>Create Assessment</button>}>
      <div className="toolbar">
        <input className="input" style={{ width: 280 }} placeholder="Search assessments" value={search} onChange={(event) => setSearch(event.target.value)} />
        <select className="select" style={{ width: 170 }} value={valid} onChange={(event) => setValid(event.target.value)}>
          <option value="">All</option><option value="true">Active</option><option value="false">Inactive</option>
        </select>
      </div>
      <ErrorBox message={practices.error} />
      {practices.loading ? <Empty label="Loading assessments..." /> : (
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>Assessment</th><th>Deadline</th><th>Duration</th><th>Questions</th><th>Status</th><th>Actions</th></tr></thead>
            <tbody>
              {(practices.data ?? []).map((practice) => (
                <tr key={practice.practice_id}>
                  <td><div className="strong">{practice.title}</div><div className="muted small">{practice.description || 'No description'}</div><div className="mono muted">{practice.practice_id}</div></td>
                  <td>{formatDateTime(practice.deadline)}</td>
                  <td>{practice.duration_minutes} min</td>
                  <td>{practice.question_ids.length}</td>
                  <td><StatusPill active={practice.is_valid} /></td>
                  <td>
                    <div className="toolbar" style={{ margin: 0 }}>
                      <button className="btn btn-secondary" type="button" onClick={() => { setSelectedPractice(practice.practice_id); openModal('assignPractice'); }}>Assign</button>
                      <button className="btn btn-secondary" type="button" onClick={() => toggle(practice)}>{practice.is_valid ? 'Disable' : 'Enable'}</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Panel>
  );
}

function SessionsPage({ openModal, setSelectedSession }: { openModal: (modal: ModalName) => void; setSelectedSession: (id: string) => void }) {
  const [finished, setFinished] = useState('');
  const sessions = useLoad(() => apiRequest<TestSession[]>(`/admin/test-sessions${queryString({ is_finished: finished, limit: 100 })}`), [finished]);

  return (
    <Panel title="Test Sessions" description="Review scoring, lock status, and submitted answers.">
      <div className="toolbar">
        <select className="select" style={{ width: 190 }} value={finished} onChange={(event) => setFinished(event.target.value)}>
          <option value="">All sessions</option><option value="false">Active</option><option value="true">Finished</option>
        </select>
        <button className="btn btn-secondary" type="button" onClick={sessions.refresh}>Refresh</button>
      </div>
      <ErrorBox message={sessions.error} />
      {sessions.loading ? <Empty label="Loading sessions..." /> : (
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>Session</th><th>User</th><th>Practice</th><th>Score</th><th>Status</th><th>Started</th><th>Answers</th></tr></thead>
            <tbody>
              {(sessions.data ?? []).map((session) => (
                <tr key={session.session_id}>
                  <td className="mono">{session.session_id}</td>
                  <td className="mono">{session.user_id}</td>
                  <td className="mono">{session.practice_id}</td>
                  <td><Score value={session.overall_points} /></td>
                  <td><StatusPill active={session.is_finished} trueLabel="Finished" falseLabel="Active" /></td>
                  <td>{formatDateTime(session.started_time)}</td>
                  <td><button className="btn btn-secondary" type="button" onClick={() => { setSelectedSession(session.session_id); openModal('sessionAnswers'); }}>Open</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Panel>
  );
}

function CreateUserModal({ onClose, onDone, practices, companies, authRole }: { onClose: () => void; onDone: (notice: Notice) => void; practices: Practice[]; companies: Company[]; authRole: Role }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [created, setCreated] = useState<CreatedUser | null>(null);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setLoading(true);
    setError(null);
    const form = new FormData(event.currentTarget);
    const payload = {
      username: asString(form.get('username')) || undefined,
      password: asString(form.get('password')) || undefined,
      role: asString(form.get('role')) as Role || 'USER',
      name: asString(form.get('name')),
      surname: asString(form.get('surname')),
      age: asNumber(form.get('age'), 18),
      email: asString(form.get('email')) || undefined,
      company_id: asString(form.get('company_id')) || undefined,
      group_name: asString(form.get('group_name')) || undefined,
      practice_id: asString(form.get('practice_id')) || undefined,
      send_invitation: form.get('send_invitation') === 'on',
      frontend_test_base_url: asString(form.get('frontend_test_base_url')) || undefined,
    };

    try {
      const result = await apiRequest<CreatedUser>('/admin/users', { method: 'POST', body: JSON.stringify(payload) });
      setCreated(result);
      onDone({ type: 'success', message: `Created ${result.username}. Copy the generated password now if one was returned.` });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create user.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal title="Create User" onClose={onClose}>
      <form className="form-grid" onSubmit={submit}>
        <ErrorBox message={error} />
        <div className="field"><label>Name</label><input className="input" name="name" required /></div>
        <div className="field"><label>Surname</label><input className="input" name="surname" required /></div>
        <div className="field"><label>Username</label><input className="input" name="username" placeholder="Optional auto-generated" /></div>
        <div className="field"><label>Password</label><input className="input" name="password" placeholder="Optional generated" /></div>
        <div className="field"><label>Age</label><input className="input" name="age" type="number" min="0" defaultValue="18" required /></div>
        <div className="field"><label>Email</label><input className="input" name="email" type="email" /></div>
        <div className="field"><label>Role</label><select className="select" name="role" defaultValue="USER"><option value="USER">USER</option>{authRole === 'SUPERADMIN' && <><option value="ADMIN">ADMIN</option><option value="SUPERADMIN">SUPERADMIN</option></>}</select></div>
        <div className="field"><label>Group</label><input className="input" name="group_name" /></div>
        <div className="field"><label>Company</label><select className="select" name="company_id"><option value="">Default scope</option>{companies.map((company) => <option key={company.id} value={company.id}>{company.name}</option>)}</select></div>
        <div className="field"><label>Assign Assessment</label><select className="select" name="practice_id"><option value="">No assignment</option>{practices.map((practice) => <option key={practice.practice_id} value={practice.practice_id}>{practice.title}</option>)}</select></div>
        <div className="field full"><label>Student test base URL</label><input className="input" name="frontend_test_base_url" defaultValue={studentTestBaseUrl()} /></div>
        <label className="check-row full"><input type="checkbox" name="send_invitation" /> Send invitation email</label>
        {created && <div className="success full">Username: <span className="mono">{created.username}</span>{created.password && <> · Password: <span className="mono">{created.password}</span></>}</div>}
        <div className="toolbar full"><button className="btn btn-primary" type="submit" disabled={loading}>{loading ? 'Creating...' : 'Create user'}</button><button className="btn btn-secondary" type="button" onClick={onClose}>Done</button></div>
      </form>
    </Modal>
  );
}

function BulkUsersModal({ onClose, onDone, practices, companies }: { onClose: () => void; onDone: (notice: Notice) => void; practices: Practice[]; companies: Company[] }) {
  const [result, setResult] = useState<BulkUserCreateResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setLoading(true);
    setError(null);
    const form = new FormData(event.currentTarget);
    const rawRows = asString(form.get('users'));
    const groupName = asString(form.get('group_name')) || undefined;

    const users = rawRows.split('\n').map((line) => line.trim()).filter(Boolean).map((line) => {
      const [name = '', surname = '', email = '', age = '18', username = ''] = line.split(',').map((part) => part.trim());
      return { name, surname, email, age: Number(age) || 18, username: username || undefined, group_name: groupName };
    });

    try {
      const response = await apiRequest<BulkUserCreateResponse>('/admin/users/bulk', {
        method: 'POST',
        body: JSON.stringify({
          users,
          role: 'USER',
          company_id: asString(form.get('company_id')) || undefined,
          group_name: groupName,
          practice_id: asString(form.get('practice_id')) || undefined,
          send_invitation: form.get('send_invitation') === 'on',
          skip_existing: form.get('skip_existing') !== 'off',
          frontend_test_base_url: asString(form.get('frontend_test_base_url')) || undefined,
        }),
      });
      setResult(response);
      onDone({ type: 'success', message: `Bulk import complete: ${response.created_count} created, ${response.existing_count} existing, ${response.failed_count} failed.` });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Bulk creation failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal title="Bulk Student Invitation" onClose={onClose} wide>
      <form className="grid" onSubmit={submit}>
        <ErrorBox message={error} />
        <div className="form-grid">
          <div className="field"><label>Group</label><input className="input" name="group_name" placeholder="CS-2026-A" /></div>
          <div className="field"><label>Company</label><select className="select" name="company_id"><option value="">Default scope</option>{companies.map((company) => <option key={company.id} value={company.id}>{company.name}</option>)}</select></div>
          <div className="field"><label>Assessment</label><select className="select" name="practice_id"><option value="">No assignment</option>{practices.map((practice) => <option key={practice.practice_id} value={practice.practice_id}>{practice.title}</option>)}</select></div>
          <div className="field"><label>Student test base URL</label><input className="input" name="frontend_test_base_url" defaultValue={studentTestBaseUrl()} /></div>
        </div>
        <div className="field">
          <label>Students, one per line: name,surname,email,age,username(optional)</label>
          <textarea className="textarea" name="users" required placeholder="Ali,Karimov,ali@example.edu,19&#10;Malika,Rasulova,malika@example.edu,20" />
        </div>
        <label className="check-row"><input type="checkbox" name="send_invitation" defaultChecked /> Send invitation emails</label>
        <label className="check-row"><input type="checkbox" name="skip_existing" defaultChecked /> Skip existing emails/usernames</label>
        {result && <CredentialsResult users={[...result.created, ...result.existing]} />}
        <div className="toolbar"><button className="btn btn-primary" type="submit" disabled={loading}>{loading ? 'Processing...' : 'Create and invite'}</button><button className="btn btn-secondary" type="button" onClick={onClose}>Done</button></div>
      </form>
    </Modal>
  );
}

function CredentialsResult({ users }: { users: CreatedUser[] }) {
  if (users.length === 0) return null;
  return (
    <div className="table-wrap">
      <table className="table">
        <thead><tr><th>Username</th><th>Password</th><th>Email</th><th>Invitation</th></tr></thead>
        <tbody>{users.map((user) => <tr key={`${user.id}-${user.username}`}><td className="mono">{user.username}</td><td className="mono">{user.password || 'Existing'}</td><td>{user.email || 'No email'}</td><td>{user.invitation_sent ? 'Sent' : user.invitation_error || 'Not sent'}</td></tr>)}</tbody>
      </table>
    </div>
  );
}

function CreateVacancyModal({ onClose, onDone, companies }: { onClose: () => void; onDone: (notice: Notice) => void; companies: Company[] }) {
  const [error, setError] = useState<string | null>(null);
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const payload = {
      job_name: asString(form.get('job_name')),
      job_description: asString(form.get('job_description')),
      tag: asString(form.get('tag')),
      start_date: asString(form.get('start_date')),
      end_date: asString(form.get('end_date')),
      company_id: asString(form.get('company_id')) || undefined,
      is_available: form.get('is_available') === 'on',
    };
    try {
      await apiRequest<Vacancy>('/admin/vacancies', { method: 'POST', body: JSON.stringify(payload) });
      onDone({ type: 'success', message: 'Vacancy created.' });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create vacancy.');
    }
  };
  return (
    <Modal title="Create Vacancy" onClose={onClose}>
      <form className="form-grid" onSubmit={submit}>
        <ErrorBox message={error} />
        <div className="field"><label>Job name</label><input className="input" name="job_name" required /></div>
        <div className="field"><label>Tag</label><input className="input" name="tag" required /></div>
        <div className="field"><label>Start date</label><input className="input" type="date" name="start_date" defaultValue={today()} required /></div>
        <div className="field"><label>End date</label><input className="input" type="date" name="end_date" defaultValue={today()} required /></div>
        <div className="field full"><label>Company</label><select className="select" name="company_id"><option value="">Default scope</option>{companies.map((company) => <option key={company.id} value={company.id}>{company.name}</option>)}</select></div>
        <div className="field full"><label>Description</label><textarea className="textarea" name="job_description" required /></div>
        <label className="check-row full"><input type="checkbox" name="is_available" defaultChecked /> Available</label>
        <div className="toolbar full"><button className="btn btn-primary" type="submit">Create vacancy</button></div>
      </form>
    </Modal>
  );
}

function CreateQuestionModal({ onClose, onDone }: { onClose: () => void; onDone: (notice: Notice) => void }) {
  const [options, setOptions] = useState(['', '', '', '']);
  const [correctIndex, setCorrectIndex] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const cleanOptions = options.map((text) => ({ text: text.trim() })).filter((option) => option.text);
    if (cleanOptions.length < 2) {
      setError('A question needs at least two options.');
      return;
    }
    try {
      await apiRequest<Question>('/admin/questions', {
        method: 'POST',
        body: JSON.stringify({
          text: asString(form.get('text')),
          category: asString(form.get('category')) || undefined,
          points: asNumber(form.get('points'), 1),
          difficulty_level: asNumber(form.get('difficulty_level'), 0.5),
          options: cleanOptions,
          correct_option_index: correctIndex,
        }),
      });
      onDone({ type: 'success', message: 'Question created.' });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create question.');
    }
  };

  return (
    <Modal title="Create Question" onClose={onClose}>
      <form className="grid" onSubmit={submit}>
        <ErrorBox message={error} />
        <div className="field"><label>Question text</label><textarea className="textarea" name="text" required /></div>
        <div className="form-grid">
          <div className="field"><label>Category</label><input className="input" name="category" placeholder="SQL, React, HR" /></div>
          <div className="field"><label>Points</label><input className="input" name="points" type="number" min="0.1" step="0.1" defaultValue="1" required /></div>
          <div className="field"><label>Difficulty 0..1</label><input className="input" name="difficulty_level" type="number" min="0" max="1" step="0.01" defaultValue="0.5" required /></div>
        </div>
        <div className="grid">
          {options.map((value, index) => (
            <div className="field" key={index}>
              <label>Option {index + 1}</label>
              <div style={{ display: 'grid', gridTemplateColumns: '32px 1fr', gap: 8, alignItems: 'center' }}>
                <input type="radio" checked={correctIndex === index} onChange={() => setCorrectIndex(index)} aria-label={`Correct option ${index + 1}`} />
                <input className="input" value={value} onChange={(event) => setOptions((current) => current.map((item, itemIndex) => itemIndex === index ? event.target.value : item))} required={index < 2} />
              </div>
            </div>
          ))}
        </div>
        <button className="btn btn-primary" type="submit">Create question</button>
      </form>
    </Modal>
  );
}

function CreatePracticeModal({ onClose, onDone, questions }: { onClose: () => void; onDone: (notice: Notice) => void; questions: QuestionSummary[] }) {
  const [selected, setSelected] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    if (selected.length === 0) {
      setError('Select at least one question.');
      return;
    }
    try {
      await apiRequest<Practice>('/admin/practices', {
        method: 'POST',
        body: JSON.stringify({
          title: asString(form.get('title')),
          description: asString(form.get('description')),
          duration_minutes: asNumber(form.get('duration_minutes'), 30),
          deadline: new Date(asString(form.get('deadline'))).toISOString(),
          question_ids: selected,
          tags: csv(asString(form.get('tags'))),
        }),
      });
      onDone({ type: 'success', message: 'Assessment created.' });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create assessment.');
    }
  };

  return (
    <Modal title="Create Assessment" onClose={onClose} wide>
      <form className="grid" onSubmit={submit}>
        <ErrorBox message={error} />
        <div className="form-grid">
          <div className="field"><label>Title</label><input className="input" name="title" required /></div>
          <div className="field"><label>Duration minutes</label><input className="input" name="duration_minutes" type="number" min="1" defaultValue="30" required /></div>
          <div className="field"><label>Deadline</label><input className="input" name="deadline" type="datetime-local" defaultValue={tomorrowDateTime()} required /></div>
          <div className="field"><label>Tags, comma separated</label><input className="input" name="tags" placeholder="frontend, junior" /></div>
          <div className="field full"><label>Description</label><textarea className="textarea" name="description" /></div>
        </div>
        <div className="field">
          <label>Questions selected: {selected.length}</label>
          <div className="question-picker">
            {questions.map((question) => (
              <label className="question-option" key={question.id}>
                <input type="checkbox" checked={selected.includes(question.id)} onChange={(event) => setSelected((current) => event.target.checked ? [...current, question.id] : current.filter((id) => id !== question.id))} />
                <span><span className="strong">{question.text}</span><span className="muted small"> · {question.category || 'General'} · {question.points} pts</span></span>
              </label>
            ))}
          </div>
        </div>
        <button className="btn btn-primary" type="submit">Create assessment</button>
      </form>
    </Modal>
  );
}

function AssignPracticeModal({ practiceId, onClose, onDone }: { practiceId: string; onClose: () => void; onDone: (notice: Notice) => void }) {
  const assignments = useLoad(() => apiRequest<PracticeAssignment[]>(`/admin/practices/${practiceId}/assignments`), [practiceId]);
  const [error, setError] = useState<string | null>(null);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    const form = new FormData(event.currentTarget);
    const payload = {
      add_user_ids: csv(asString(form.get('add_user_ids'))),
      add_groups: csv(asString(form.get('add_groups'))),
      remove_user_ids: csv(asString(form.get('remove_user_ids'))),
      remove_groups: csv(asString(form.get('remove_groups'))),
      send_invitation: form.get('send_invitation') === 'on',
      frontend_test_base_url: asString(form.get('frontend_test_base_url')) || undefined,
      invitation_message: asString(form.get('invitation_message')) || undefined,
    };
    try {
      const result = await apiRequest<AssignmentResult>(`/admin/practices/${practiceId}/assignments`, { method: 'PATCH', body: JSON.stringify(payload) });
      onDone({ type: 'success', message: `Assignments updated: ${result.added} added, ${result.removed} removed, ${result.invitation_sent} invitations sent.` });
      assignments.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Assignment update failed.');
    }
  };

  const resend = async () => {
    try {
      const result = await apiRequest<InvitationResult>(`/admin/practices/${practiceId}/invitations`, {
        method: 'POST',
        body: JSON.stringify({ include_completed: false, frontend_test_base_url: studentTestBaseUrl() }),
      });
      onDone({ type: 'success', message: `Invitations targeted ${result.targeted}; sent ${result.sent}, failed ${result.failed}.` });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not send invitations.');
    }
  };

  return (
    <Modal title="Manage Assignments" onClose={onClose} wide>
      <div className="grid">
        <ErrorBox message={error || assignments.error} />
        <form className="grid" onSubmit={submit}>
          <div className="form-grid">
            <div className="field"><label>Add user IDs, comma separated</label><textarea className="textarea" name="add_user_ids" /></div>
            <div className="field"><label>Add groups, comma separated</label><textarea className="textarea" name="add_groups" /></div>
            <div className="field"><label>Remove user IDs</label><textarea className="textarea" name="remove_user_ids" /></div>
            <div className="field"><label>Remove groups</label><textarea className="textarea" name="remove_groups" /></div>
            <div className="field full"><label>Student test base URL</label><input className="input" name="frontend_test_base_url" defaultValue={studentTestBaseUrl()} /></div>
            <div className="field full"><label>Invitation message</label><textarea className="textarea" name="invitation_message" /></div>
          </div>
          <label className="check-row"><input type="checkbox" name="send_invitation" /> Send invitations to newly added users</label>
          <div className="toolbar"><button className="btn btn-primary" type="submit">Apply assignment changes</button><button className="btn btn-secondary" type="button" onClick={resend}>Resend pending invitations</button></div>
        </form>
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>User</th><th>Assigned</th><th>Status</th><th>Completed</th></tr></thead>
            <tbody>{(assignments.data ?? []).map((assignment) => <tr key={assignment.assignment_id}><td className="mono">{assignment.user_id}</td><td>{formatDateTime(assignment.assigned_at)}</td><td><StatusPill active={assignment.is_completed} trueLabel="Completed" falseLabel="Pending" /></td><td>{formatDateTime(assignment.completed_at)}</td></tr>)}</tbody>
          </table>
        </div>
      </div>
    </Modal>
  );
}

function QuestionDetailModal({ questionId, onClose, onDone }: { questionId: string; onClose: () => void; onDone: (notice: Notice) => void }) {
  const question = useLoad(() => apiRequest<Question>(`/admin/questions/${questionId}`), [questionId]);
  const history = useLoad(() => apiRequest<QuestionHistory[]>(`/admin/questions/${questionId}/history`), [questionId]);
  const [difficulty, setDifficulty] = useState('0.5');
  const [reason, setReason] = useState('Manual adjustment');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (question.data) setDifficulty(String(question.data.difficulty_level));
  }, [question.data]);

  const updateDifficulty = async () => {
    try {
      await apiRequest(`/admin/questions/${questionId}/difficulty`, { method: 'PATCH', body: JSON.stringify({ new_difficulty: Number(difficulty), change_reason: reason }) });
      onDone({ type: 'success', message: 'Difficulty updated.' });
      question.refresh();
      history.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update difficulty.');
    }
  };

  const currentQuestion = question.data;

  return (
    <Modal title="Question Detail" onClose={onClose} wide>
      <ErrorBox message={error || question.error || history.error} />
      {!currentQuestion ? <Empty label="Loading question..." /> : (
        <div className="grid two-grid">
          <div className="grid">
            <div><div className="strong">{currentQuestion.text}</div><div className="muted">{currentQuestion.category || 'General'} · {currentQuestion.points} points</div></div>
            <div className="list-stack">
              {currentQuestion.options.map((option) => <div key={option.id} className="line-item"><span className={option.id === currentQuestion.correct_answer ? 'pill pill-green' : 'pill pill-gray'}>{option.id === currentQuestion.correct_answer ? 'Correct' : 'Option'}</span> <span className="strong">{option.text}</span><div className="mono muted">{option.id}</div></div>)}
            </div>
            <div className="form-grid">
              <div className="field"><label>Difficulty</label><input className="input" type="number" min="0" max="1" step="0.01" value={difficulty} onChange={(event) => setDifficulty(event.target.value)} /></div>
              <div className="field"><label>Reason</label><input className="input" value={reason} onChange={(event) => setReason(event.target.value)} /></div>
            </div>
            <button className="btn btn-primary" type="button" onClick={updateDifficulty}>Update difficulty</button>
          </div>
          <div>
            <h3>Difficulty History</h3>
            <div className="list-stack">{(history.data ?? []).map((item) => <div className="line-item" key={item.id}><div className="strong">{item.old_difficulty ?? '-'} to {item.new_difficulty}</div><div className="muted small">{item.change_reason}</div><div className="muted small">{formatDateTime(item.changed_at)}</div></div>)}</div>
          </div>
        </div>
      )}
    </Modal>
  );
}

function SessionAnswersModal({ sessionId, onClose }: { sessionId: string; onClose: () => void }) {
  const answers = useLoad(() => apiRequest<UserAnswer[]>(`/admin/test-sessions/${sessionId}/answers`), [sessionId]);
  return (
    <Modal title="Session Answers" onClose={onClose} wide>
      <ErrorBox message={answers.error} />
      {answers.loading ? <Empty label="Loading answers..." /> : (
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>Question</th><th>Answer</th><th>Correct</th><th>Points</th><th>Time</th></tr></thead>
            <tbody>{(answers.data ?? []).map((answer) => <tr key={answer.id}><td className="mono">{answer.question_id}</td><td className="mono">{answer.user_answer}</td><td><StatusPill active={answer.is_correct === true} trueLabel="Correct" falseLabel="Wrong" /></td><td>{answer.points_awarded ?? 0}</td><td>{answer.time_spent ?? 0}s</td></tr>)}</tbody>
          </table>
        </div>
      )}
    </Modal>
  );
}

export default function App() {
  const [auth, setAuth] = useState<AuthState | null>(() => readStoredAuth());
  const [page, navigate] = useHashPage();
  const [modal, setModal] = useState<ModalName>(null);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [selectedPractice, setSelectedPractice] = useState('');
  const [selectedQuestion, setSelectedQuestion] = useState('');
  const [selectedSession, setSelectedSession] = useState('');
  const [dataVersion, setDataVersion] = useState(0);

  const practices = useLoad(() => auth ? apiRequest<Practice[]>('/admin/practices?limit=200') : Promise.resolve([]), [auth?.token, dataVersion]);
  const questions = useLoad(() => auth ? apiRequest<QuestionSummary[]>('/admin/questions?limit=200') : Promise.resolve([]), [auth?.token, dataVersion]);
  const companies = useLoad(() => auth ? apiRequest<Company[]>('/admin/companies?limit=200') : Promise.resolve([]), [auth?.token, dataVersion]);

  const done = (nextNotice: Notice) => {
    setNotice(nextNotice);
    setDataVersion((current) => current + 1);
  };

  const closeModal = () => setModal(null);

  const logout = () => {
    clearAuth();
    setAuth(null);
  };

  const activeModal = useMemo(() => {
    if (!auth) return null;
    if (modal === 'createUser') return <CreateUserModal onClose={closeModal} onDone={done} practices={practices.data ?? []} companies={companies.data ?? []} authRole={auth.user.userRole} />;
    if (modal === 'bulkUsers') return <BulkUsersModal onClose={closeModal} onDone={done} practices={practices.data ?? []} companies={companies.data ?? []} />;
    if (modal === 'createVacancy') return <CreateVacancyModal onClose={closeModal} onDone={done} companies={companies.data ?? []} />;
    if (modal === 'createQuestion') return <CreateQuestionModal onClose={closeModal} onDone={done} />;
    if (modal === 'createPractice') return <CreatePracticeModal onClose={closeModal} onDone={done} questions={questions.data ?? []} />;
    if (modal === 'assignPractice' && selectedPractice) return <AssignPracticeModal practiceId={selectedPractice} onClose={closeModal} onDone={done} />;
    if (modal === 'questionDetail' && selectedQuestion) return <QuestionDetailModal questionId={selectedQuestion} onClose={closeModal} onDone={done} />;
    if (modal === 'sessionAnswers' && selectedSession) return <SessionAnswersModal sessionId={selectedSession} onClose={closeModal} />;
    return null;
  }, [auth, modal, practices.data, companies.data, questions.data, selectedPractice, selectedQuestion, selectedSession]);

  if (!auth) return <LoginPage onLogin={setAuth} />;

  const role = auth.user.userRole;
  if (!isAdminRole(role)) {
    return (
      <main className="login-page">
        <section className="login-panel">
          <ErrorBox message="This account is not allowed to access the admin panel." />
          <button className="btn btn-primary" type="button" onClick={logout}>Return to login</button>
        </section>
      </main>
    );
  }

  return (
    <Shell auth={auth} page={page} navigate={navigate} onLogout={logout}>
      <NoticeBox notice={notice} onClear={() => setNotice(null)} />
      <div style={{ height: 16 }} />
      {page === 'dashboard' && <DashboardPage openPage={navigate} />}
      {page === 'students' && <StudentsPage openModal={setModal} />}
      {page === 'users' && <UsersPage openModal={setModal} />}
      {page === 'vacancies' && <VacanciesPage openModal={setModal} />}
      {page === 'candidates' && <CandidatesPage />}
      {page === 'questions' && <QuestionsPage openModal={setModal} setSelectedQuestion={setSelectedQuestion} />}
      {page === 'practices' && <PracticesPage openModal={setModal} setSelectedPractice={setSelectedPractice} />}
      {page === 'sessions' && <SessionsPage openModal={setModal} setSelectedSession={setSelectedSession} />}
      {activeModal}
    </Shell>
  );
}
