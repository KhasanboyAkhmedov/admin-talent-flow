import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { ErrorBoundary } from './components/layout/ErrorBoundary';
import { PageWrapper } from './components/layout/PageWrapper';
import { ProtectedRoute } from './components/layout/ProtectedRoute';

const LoginPage = lazy(() => import('./pages/LoginPage'));
const DashboardPage = lazy(() => import('./pages/DashboardPage'));
const UsersPage = lazy(() => import('./pages/UsersPage'));
const CompaniesPage = lazy(() => import('./pages/CompaniesPage'));
const CompanyDetailPage = lazy(() => import('./pages/CompanyDetailPage'));
const VacanciesPage = lazy(() => import('./pages/VacanciesPage'));
const VacancyDetailPage = lazy(() => import('./pages/VacancyDetailPage'));
const CandidatesPage = lazy(() => import('./pages/CandidatesPage'));
const PracticesPage = lazy(() => import('./pages/PracticesPage'));
const PracticeDetailPage = lazy(() => import('./pages/PracticeDetailPage'));
const QuestionsPage = lazy(() => import('./pages/QuestionsPage'));
const TestSessionsPage = lazy(() => import('./pages/TestSessionsPage'));
const GroupsPage = lazy(() => import('./pages/GroupsPage'));
const ProfilePage = lazy(() => import('./pages/ProfilePage'));

function PageFallback() {
  return (
    <div className="min-h-[40vh] grid place-items-center">
      <div className="flex items-center gap-2 text-sm text-[var(--color-fg-muted)]">
        <span className="h-2 w-2 rounded-full bg-[#6366f1] animate-pulse" />
        Loading…
      </div>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <Suspense fallback={<PageFallback />}>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route
            path="/admin"
            element={
              <ProtectedRoute>
                <PageWrapper />
              </ProtectedRoute>
            }
          >
            <Route index element={<Navigate to="dashboard" replace />} />
            <Route path="dashboard" element={<DashboardPage />} />
            <Route path="users" element={<UsersPage />} />
            <Route path="companies" element={<CompaniesPage />} />
            <Route path="companies/:id" element={<CompanyDetailPage />} />
            <Route path="vacancies" element={<VacanciesPage />} />
            <Route path="vacancies/:id" element={<VacancyDetailPage />} />
            <Route path="candidates" element={<CandidatesPage />} />
            <Route path="practices" element={<PracticesPage />} />
            <Route path="practices/:id" element={<PracticeDetailPage />} />
            <Route path="questions" element={<QuestionsPage />} />
            <Route path="test-sessions" element={<TestSessionsPage />} />
            <Route path="groups" element={<GroupsPage />} />
            <Route path="profile" element={<ProfilePage />} />
          </Route>
          <Route path="/" element={<Navigate to="/admin/dashboard" replace />} />
          <Route path="*" element={<Navigate to="/admin/dashboard" replace />} />
        </Routes>
      </Suspense>
    </ErrorBoundary>
  );
}
