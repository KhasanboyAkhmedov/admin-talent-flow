import { useMemo, useState } from 'react';
import { toast } from 'sonner';
import { Activity, AlertTriangle, ListChecks, Trash2 } from 'lucide-react';
import { PageHeader } from '../components/ui/PageHeader';
import { Card, CardHeader } from '../components/ui/Card';
import { Table } from '../components/ui/Table';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Select } from '../components/ui/Select';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { SlideOver } from '../components/ui/SlideOver';
import { OffsetPagination } from '../components/ui/Pagination';
import {
  useDeleteTestSession,
  useSessionAnswers,
  useSessionEvents,
  useTestSession,
  useTestSessions,
  type TestSessionsParams,
} from '../hooks/useTestSessions';
import { apiErrorMessage } from '../lib/api';
import { formatDateTime, formatRelative } from '../lib/utils';
import type { AdminTestSessionOut } from '../types/api';

const PAGE_SIZE = 20;

export default function TestSessionsPage() {
  const [finishedFilter, setFinishedFilter] = useState<'all' | 'true' | 'false'>('all');
  const [minScore, setMinScore] = useState('');
  const [startedAfter, setStartedAfter] = useState('');
  const [offset, setOffset] = useState(0);
  const [selected, setSelected] = useState<AdminTestSessionOut | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<AdminTestSessionOut | null>(null);

  const params = useMemo<TestSessionsParams>(
    () => ({
      is_finished:
        finishedFilter === 'all' ? undefined : finishedFilter === 'true',
      min_score: minScore ? Number(minScore) : undefined,
      started_after: startedAfter || undefined,
      offset,
      limit: PAGE_SIZE,
    }),
    [finishedFilter, minScore, startedAfter, offset],
  );

  const sessions = useTestSessions(params);
  const deleteSession = useDeleteTestSession();

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="Audit"
        title="Test sessions"
        description="Inspect scores, time spent, and anti-cheat events for every attempt."
      />

      <Card>
        <div className="flex flex-wrap items-end gap-3 mb-4">
          <div className="w-[160px]">
            <Select
              value={finishedFilter}
              onChange={(e) => {
                setFinishedFilter(e.target.value as typeof finishedFilter);
                setOffset(0);
              }}
            >
              <option value="all">All sessions</option>
              <option value="true">Finished</option>
              <option value="false">In progress</option>
            </Select>
          </div>
          <div className="w-[140px]">
            <Input
              placeholder="Min score"
              type="number"
              min={0}
              max={100}
              value={minScore}
              onChange={(e) => {
                setMinScore(e.target.value);
                setOffset(0);
              }}
            />
          </div>
          <div className="w-[200px]">
            <Input
              type="date"
              value={startedAfter}
              onChange={(e) => {
                setStartedAfter(e.target.value);
                setOffset(0);
              }}
            />
          </div>
        </div>

        <Table
          data={sessions.data?.items ?? []}
          rowKey={(s) => s.session_id}
          loading={sessions.isLoading}
          onRowClick={(s) => setSelected(s)}
          emptyState="No test sessions match these filters."
          columns={[
            {
              key: 'user',
              header: 'User',
              cell: (s) => (
                <span className="text-[var(--color-fg)]">
                  {s.user?.full_name || s.user?.username || s.user_id}
                </span>
              ),
            },
            {
              key: 'practice',
              header: 'Practice',
              cell: (s) => (
                <span className="text-[var(--color-fg-soft)]">{s.practice_title || s.practice_id}</span>
              ),
            },
            {
              key: 'score',
              header: 'Score',
              cell: (s) => {
                const pct = s.score_percentage ?? s.overall_points;
                return (
                  <span className="text-[var(--color-fg)]">
                    {Math.round(pct <= 1 ? pct * 100 : pct)}%
                  </span>
                );
              },
            },
            {
              key: 'started',
              header: 'Started',
              cell: (s) => (
                <span className="text-xs text-[var(--color-fg-muted)]">{formatRelative(s.started_time)}</span>
              ),
            },
            {
              key: 'finished',
              header: 'Status',
              cell: (s) =>
                s.is_finished ? (
                  <Badge tone="success">Finished</Badge>
                ) : (
                  <Badge tone="warning">In progress</Badge>
                ),
            },
            {
              key: 'events',
              header: 'Events',
              cell: (s) =>
                typeof s.events_count === 'number' && s.events_count > 0 ? (
                  <Badge tone="danger">{s.events_count} flags</Badge>
                ) : (
                  <span className="text-[var(--color-fg-subtle)]">—</span>
                ),
            },
            {
              key: 'actions',
              header: '',
              headerClassName: 'w-12',
              cell: (s) => (
                <button
                  type="button"
                  className="text-[var(--color-fg-subtle)] hover:text-[var(--color-danger-fg)] p-1.5 rounded-md hover:bg-[var(--color-danger-soft)]"
                  onClick={(e) => {
                    e.stopPropagation();
                    setDeleteTarget(s);
                  }}
                  aria-label="Delete"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              ),
            },
          ]}
        />

        {sessions.data && (
          <OffsetPagination
            offset={sessions.data.offset ?? offset}
            limit={sessions.data.limit ?? PAGE_SIZE}
            total={sessions.data.total ?? 0}
            onChange={setOffset}
          />
        )}
      </Card>

      <SlideOver
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title="Session detail"
        description={selected ? selected.session_id : undefined}
        width="lg"
      >
        {selected && <SessionDetail sessionId={selected.session_id} />}
      </SlideOver>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete session"
        description={<p>Remove this session record? Answers and events will also be deleted.</p>}
        destructive
        confirmLabel="Delete"
        loading={deleteSession.isPending}
        onConfirm={async () => {
          if (!deleteTarget) return;
          try {
            await deleteSession.mutateAsync(deleteTarget.session_id);
            toast.success('Session deleted');
            setDeleteTarget(null);
          } catch (err) {
            toast.error(apiErrorMessage(err));
          }
        }}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}

function SessionDetail({ sessionId }: { sessionId: string }) {
  const session = useTestSession(sessionId);
  const answers = useSessionAnswers(sessionId);
  const events = useSessionEvents(sessionId);

  return (
    <div className="flex flex-col gap-5">
      <div className="grid grid-cols-3 gap-3">
        <Stat
          label="Score"
          value={
            session.data
              ? `${Math.round(
                  (session.data.score_percentage ?? session.data.overall_points) <= 1
                    ? (session.data.score_percentage ?? session.data.overall_points) * 100
                    : (session.data.score_percentage ?? session.data.overall_points),
                )}%`
              : '—'
          }
        />
        <Stat
          label="Status"
          value={session.data?.is_finished ? 'Finished' : 'In progress'}
        />
        <Stat label="Started" value={formatDateTime(session.data?.started_time)} />
      </div>

      <Card padding="sm">
        <CardHeader
          title="Answers"
          description="What the user submitted, with correctness and time spent"
          action={<ListChecks className="h-4 w-4 text-[var(--color-fg-subtle)]" />}
        />
        <Table
          data={answers.data?.items ?? []}
          rowKey={(a) => a.id}
          loading={answers.isLoading}
          emptyState="No answers recorded."
          columns={[
            {
              key: 'q',
              header: 'Question',
              cell: (a) => (
                <span className="text-[var(--color-fg)] text-xs">{a.question_text || a.question_id}</span>
              ),
            },
            {
              key: 'answer',
              header: 'Answer',
              cell: (a) => <span className="text-xs">{a.user_answer || '—'}</span>,
            },
            {
              key: 'correct',
              header: '',
              cell: (a) =>
                a.is_correct ? (
                  <Badge tone="success">Correct</Badge>
                ) : a.is_correct === false ? (
                  <Badge tone="danger">Wrong</Badge>
                ) : (
                  <span className="text-[var(--color-fg-subtle)]">—</span>
                ),
            },
            {
              key: 'time',
              header: 'Time',
              cell: (a) =>
                typeof a.time_spent === 'number' ? (
                  <span className="text-xs text-[var(--color-fg-muted)]">{a.time_spent}s</span>
                ) : (
                  <span className="text-[var(--color-fg-subtle)]">—</span>
                ),
            },
          ]}
        />
      </Card>

      <Card padding="sm">
        <CardHeader
          title="Anti-cheat events"
          description="System-recorded violations and notices"
          action={<AlertTriangle className="h-4 w-4 text-[var(--color-danger-fg)]" />}
        />
        {events.isLoading ? (
          <div className="text-[var(--color-fg-muted)] text-sm">Loading…</div>
        ) : !events.data || events.data.length === 0 ? (
          <div className="text-sm text-[var(--color-fg-muted)] flex items-center gap-2">
            <Activity className="h-4 w-4" /> No events recorded.
          </div>
        ) : (
          <ul className="flex flex-col gap-2">
            {events.data.map((e) => (
              <li
                key={e.id}
                className={`rounded-lg border p-3 ${
                  e.severity === 'critical'
                    ? 'border-[rgba(244,63,94,0.3)] bg-[var(--color-danger-soft)]'
                    : e.severity === 'warn'
                      ? 'border-[rgba(245,158,11,0.3)] bg-[var(--color-warning-soft)]'
                      : 'border-[var(--color-border-strong)]'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm text-[var(--color-fg)]">{e.event_type}</span>
                  <Badge
                    tone={
                      e.severity === 'critical'
                        ? 'danger'
                        : e.severity === 'warn'
                          ? 'warning'
                          : 'info'
                    }
                  >
                    {e.severity}
                  </Badge>
                </div>
                <div className="text-xs text-[var(--color-fg-muted)] mt-1">
                  {formatRelative(e.created_at)}
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="glass rounded-xl p-3">
      <p className="text-[11px] uppercase tracking-wider text-[var(--color-fg-subtle)]">{label}</p>
      <p className="font-display text-base text-[var(--color-fg)] mt-1">{value}</p>
    </div>
  );
}
