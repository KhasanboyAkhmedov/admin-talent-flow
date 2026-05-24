import { Link } from 'react-router-dom';
import {
  Activity,
  ArrowRight,
  Briefcase,
  CheckCircle2,
  ClipboardList,
  GraduationCap,
  LayoutDashboard,
  ListChecks,
  TrendingUp,
  Users,
  UserSquare,
} from 'lucide-react';
import { Card, CardHeader } from '../components/ui/Card';
import { StatsCard } from '../components/ui/StatsCard';
import { PageHeader } from '../components/ui/PageHeader';
import { useDashboardActivity, useDashboardSummary } from '../hooks/useDashboard';
import { formatInteger, formatRelative } from '../lib/utils';
import { Skeleton } from '../components/ui/Skeleton';
import { EmptyState } from '../components/ui/EmptyState';

const QUICK_LINKS = [
  { to: '/admin/users', label: 'Users', icon: Users },
  { to: '/admin/practices', label: 'Practices', icon: ClipboardList },
  { to: '/admin/candidates', label: 'Candidates', icon: UserSquare },
  { to: '/admin/vacancies', label: 'Vacancies', icon: Briefcase },
  { to: '/admin/questions', label: 'Questions', icon: ListChecks },
  { to: '/admin/test-sessions', label: 'Test Sessions', icon: GraduationCap },
];

export default function DashboardPage() {
  const summary = useDashboardSummary();
  const activity = useDashboardActivity(15);

  const data = summary.data;
  const avgScore = data?.average_test_score ?? 0;
  const avgScorePct = Math.round(avgScore <= 1 ? avgScore * 100 : avgScore);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="Overview"
        title="Admin Dashboard"
        description="Monitor hiring activity, testing coverage, and student progress at a glance."
      />

      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatsCard
          icon={Users}
          accent="accent"
          label="Total Users"
          value={formatInteger(data?.total_users)}
          hint={data ? `${formatInteger(data.total_candidates)} candidates` : undefined}
          loading={summary.isLoading}
        />
        <StatsCard
          icon={Briefcase}
          accent="success"
          label="Active Vacancies"
          value={formatInteger(data?.active_vacancies)}
          hint={data ? `${formatInteger(data.total_vacancies)} total` : undefined}
          loading={summary.isLoading}
        />
        <StatsCard
          icon={CheckCircle2}
          accent="info"
          label="Completed Sessions"
          value={formatInteger(data?.completed_test_sessions)}
          hint={data ? `${formatInteger(data.active_test_sessions)} active` : undefined}
          loading={summary.isLoading}
        />
        <StatsCard
          icon={TrendingUp}
          accent="warning"
          label="Average Score"
          value={`${avgScorePct}%`}
          hint={data ? `${formatInteger(data.total_practices)} practices` : undefined}
          loading={summary.isLoading}
        />
      </section>

      <section className="grid grid-cols-1 lg:grid-cols-[1.4fr_1fr] gap-4">
        <Card>
          <CardHeader
            title="Recent activity"
            description="Latest test sessions, assignments, and user actions"
            action={
              <span className="text-[11px] uppercase tracking-wider text-[var(--color-fg-subtle)] flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-[#10b981] animate-pulse" />
                Live
              </span>
            }
          />
          {activity.isLoading ? (
            <div className="flex flex-col gap-3">
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="flex items-center gap-3">
                  <Skeleton className="h-9 w-9 rounded-full" />
                  <div className="flex-1">
                    <Skeleton className="h-3 w-3/4" />
                    <Skeleton className="h-2.5 mt-2" width="40%" />
                  </div>
                </div>
              ))}
            </div>
          ) : (activity.data?.items?.length ?? 0) === 0 ? (
            <EmptyState
              icon={Activity}
              title="No activity yet"
              description="Once students start testing, their progress will appear here."
            />
          ) : (
            <ul className="flex flex-col divide-y divide-[var(--color-border)]">
              {(activity.data?.items ?? []).map((item, idx) => (
                <li key={item.id ?? idx} className="py-3 flex items-start gap-3">
                  <div className="h-9 w-9 rounded-full bg-[var(--color-accent-soft)] grid place-items-center shrink-0">
                    <Activity className="h-4 w-4 text-[var(--color-accent-fg)]" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-[var(--color-fg)]">
                      <span className="font-medium">
                        {item.user_full_name || item.username || 'A user'}
                      </span>{' '}
                      <span className="text-[var(--color-fg-muted)]">
                        {item.message || (item.type ? item.type.replace(/_/g, ' ') : 'event')}
                      </span>
                      {item.practice_title && (
                        <>
                          {' '}
                          <span className="text-[var(--color-fg-muted)]">·</span>{' '}
                          <span className="text-[var(--color-accent-fg)]">{item.practice_title}</span>
                        </>
                      )}
                    </p>
                    <p className="text-xs text-[var(--color-fg-subtle)] mt-0.5">
                      {formatRelative(item.timestamp || item.created_at)}
                      {typeof item.score === 'number' && (
                        <>
                          {' · '}
                          <span className="text-[var(--color-success-fg)]">
                            {Math.round(item.score <= 1 ? item.score * 100 : item.score)}%
                          </span>
                        </>
                      )}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card>
          <CardHeader title="Quick links" description="Jump into common admin tasks" />
          <div className="grid grid-cols-2 gap-2">
            {QUICK_LINKS.map(({ to, label, icon: Icon }) => (
              <Link
                key={to}
                to={to}
                className="group flex items-center justify-between gap-3 p-3 rounded-lg border border-[var(--color-border)] hover:border-[rgba(99,102,241,0.4)] hover:bg-[var(--color-accent-soft)]/40 transition-colors"
              >
                <span className="flex items-center gap-2.5">
                  <span className="h-8 w-8 rounded-lg bg-[var(--color-surface-2)] grid place-items-center text-[var(--color-accent-fg)]">
                    <Icon className="h-4 w-4" />
                  </span>
                  <span className="text-sm text-[var(--color-fg)]">{label}</span>
                </span>
                <ArrowRight className="h-4 w-4 text-[var(--color-fg-subtle)] group-hover:text-[var(--color-fg)] transition-colors" />
              </Link>
            ))}
          </div>

          <div className="mt-5 p-4 rounded-xl bg-[rgba(99,102,241,0.05)] border border-[rgba(99,102,241,0.18)]">
            <div className="flex items-center gap-2 mb-2">
              <LayoutDashboard className="h-4 w-4 text-[var(--color-accent-fg)]" />
              <span className="text-xs font-medium text-[var(--color-accent-fg)] uppercase tracking-wider">
                System snapshot
              </span>
            </div>
            <ul className="text-sm text-[var(--color-fg-soft)] space-y-1.5">
              <li className="flex justify-between">
                <span className="text-[var(--color-fg-muted)]">Total questions</span>
                <span className="font-medium">{formatInteger(data?.total_questions)}</span>
              </li>
              <li className="flex justify-between">
                <span className="text-[var(--color-fg-muted)]">Active practices</span>
                <span className="font-medium">{formatInteger(data?.active_practices)}</span>
              </li>
              <li className="flex justify-between">
                <span className="text-[var(--color-fg-muted)]">Active sessions</span>
                <span className="font-medium">{formatInteger(data?.active_test_sessions)}</span>
              </li>
            </ul>
          </div>
        </Card>
      </section>
    </div>
  );
}
