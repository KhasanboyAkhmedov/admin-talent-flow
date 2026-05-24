import { useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import {
  ArrowLeft,
  CheckCircle2,
  Send,
  UserMinus,
  UserPlus,
} from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Card, CardHeader } from '../components/ui/Card';
import { Tabs } from '../components/ui/Tabs';
import { Badge } from '../components/ui/Badge';
import { Skeleton } from '../components/ui/Skeleton';
import { Table } from '../components/ui/Table';
import { Input } from '../components/ui/Input';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { UserPicker, type PickedGroup, type PickedUser } from '../components/ui/UserPicker';
import {
  usePractice,
  usePracticeAssignments,
  usePracticeQuestions,
  useUpdateAssignments,
} from '../hooks/usePractices';
import { formatDateTime, formatRelative, clampString, initials } from '../lib/utils';
import { apiErrorMessage } from '../lib/api';
import type { PracticeAssignmentOut } from '../types/api';

type Tab = 'overview' | 'questions' | 'assign';

export default function PracticeDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const practice = usePractice(id);
  const [tab, setTab] = useState<Tab>('overview');
  const questions = usePracticeQuestions(tab === 'questions' ? id : undefined);
  const assignments = usePracticeAssignments(tab === 'assign' ? id : undefined, {
    limit: 50,
  });
  const updateAssignments = useUpdateAssignments();

  return (
    <div className="flex flex-col gap-6">
      <Button
        variant="ghost"
        size="sm"
        onClick={() => navigate(-1)}
        leftIcon={<ArrowLeft className="h-4 w-4" />}
        className="self-start"
      >
        Back
      </Button>

      <Card>
        {practice.isLoading ? (
          <Skeleton className="h-20" />
        ) : !practice.data ? (
          <p className="text-[var(--color-fg-muted)]">Practice not found.</p>
        ) : (
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-1.5 mb-2">
                {practice.data.is_valid ? (
                  <Badge tone="success">Valid</Badge>
                ) : (
                  <Badge tone="danger">Invalid</Badge>
                )}
                {practice.data.tags.map((t) => (
                  <Badge key={t} tone="muted">
                    {t}
                  </Badge>
                ))}
              </div>
              <h2 className="font-display text-2xl text-[var(--color-fg)]">{practice.data.title}</h2>
              {practice.data.description && (
                <p className="text-sm text-[var(--color-fg-muted)] mt-2 max-w-2xl whitespace-pre-wrap">
                  {practice.data.description}
                </p>
              )}
              <div className="text-xs text-[var(--color-fg-muted)] mt-4 flex flex-wrap gap-x-4 gap-y-1">
                <span>Duration: {practice.data.duration_minutes} min</span>
                <span>Deadline: {formatDateTime(practice.data.deadline)}</span>
                <span>Created {formatRelative(practice.data.created_at)}</span>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button onClick={() => setTab('assign')} leftIcon={<UserPlus className="h-4 w-4" />}>
                Assign people
              </Button>
            </div>
          </div>
        )}
      </Card>

      <Card padding="none">
        <Tabs
          tabs={[
            { key: 'overview', label: 'Overview' },
            {
              key: 'questions',
              label: 'Questions',
              count: practice.data?.question_count ?? practice.data?.question_ids.length,
            },
            {
              key: 'assign',
              label: 'Assignments',
              count: practice.data?.assignment_count,
            },
          ]}
          active={tab}
          onChange={(k) => setTab(k as Tab)}
          className="px-4"
        />
        <div className="p-4">
          {tab === 'overview' && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <Stat label="Questions" value={practice.data?.question_count ?? '—'} />
              <Stat label="Assigned" value={practice.data?.assignment_count ?? '—'} />
              <Stat label="Completed" value={practice.data?.completed_count ?? '—'} />
            </div>
          )}

          {tab === 'questions' && (
            <Table
              data={questions.data ?? []}
              rowKey={(q) => q.id}
              loading={questions.isLoading}
              emptyState="No questions linked."
              columns={[
                {
                  key: 'text',
                  header: 'Question',
                  cell: (q) => <span className="text-[var(--color-fg)]">{clampString(q.text, 120)}</span>,
                },
                {
                  key: 'category',
                  header: 'Category',
                  cell: (q) =>
                    q.category ? <Badge tone="accent">{q.category}</Badge> : <span className="text-[var(--color-fg-subtle)]">—</span>,
                },
                {
                  key: 'difficulty',
                  header: 'Difficulty',
                  cell: (q) => <span>{q.difficulty_level.toFixed(2)}</span>,
                },
                {
                  key: 'points',
                  header: 'Points',
                  cell: (q) => <span>{q.points}</span>,
                },
              ]}
            />
          )}

          {tab === 'assign' && id && (
            <AssignmentWorkspace
              practiceId={id}
              assignments={assignments.data?.items ?? []}
              loading={assignments.isLoading}
              applying={updateAssignments.isPending}
              onApply={async (payload) => {
                try {
                  const result = await updateAssignments.mutateAsync({ id, data: payload });
                  toast.success(
                    `Assigned ${result.added} · removed ${result.removed}` +
                      (result.invitation_sent ? ` · invites sent ${result.invitation_sent}` : ''),
                  );
                } catch (err) {
                  toast.error(apiErrorMessage(err));
                  throw err;
                }
              }}
            />
          )}
        </div>
      </Card>
    </div>
  );
}

interface AssignmentWorkspaceProps {
  practiceId: string;
  assignments: PracticeAssignmentOut[];
  loading: boolean;
  applying: boolean;
  onApply: (payload: {
    add_user_ids: string[];
    add_groups: string[];
    remove_user_ids: string[];
    remove_groups: string[];
    send_invitation?: boolean;
    invitation_url?: string;
  }) => Promise<void>;
}

function AssignmentWorkspace({
  practiceId: _practiceId,
  assignments,
  loading,
  applying,
  onApply,
}: AssignmentWorkspaceProps) {
  const [pickedUsers, setPickedUsers] = useState<PickedUser[]>([]);
  const [pickedGroups, setPickedGroups] = useState<PickedGroup[]>([]);
  const [sendInvitation, setSendInvitation] = useState(false);
  const [invitationUrl, setInvitationUrl] = useState('');
  const [removeTarget, setRemoveTarget] = useState<PracticeAssignmentOut | null>(null);

  const assignedUserIds = useMemo(() => assignments.map((a) => a.user_id), [assignments]);

  const handleAssign = async () => {
    if (pickedUsers.length === 0 && pickedGroups.length === 0) {
      toast.error('Pick at least one user or group.');
      return;
    }
    await onApply({
      add_user_ids: pickedUsers.map((u) => u.id),
      add_groups: pickedGroups.map((g) => g.group_name),
      remove_user_ids: [],
      remove_groups: [],
      send_invitation: sendInvitation || undefined,
      invitation_url: sendInvitation && invitationUrl ? invitationUrl : undefined,
    });
    setPickedUsers([]);
    setPickedGroups([]);
  };

  const handleRemove = async (assignment: PracticeAssignmentOut) => {
    await onApply({
      add_user_ids: [],
      add_groups: [],
      remove_user_ids: [assignment.user_id],
      remove_groups: [],
    });
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Pick panel */}
        <Card>
          <CardHeader
            title="Add people"
            description="Search any user or pick a whole group. They'll receive access immediately."
          />
          <div className="mt-3">
            <UserPicker
              selectedUsers={pickedUsers}
              selectedGroups={pickedGroups}
              onChangeUsers={setPickedUsers}
              onChangeGroups={setPickedGroups}
              excludeUserIds={assignedUserIds}
              listHeight="320px"
            />
          </div>

          <div className="mt-4 flex flex-col gap-3 border-t border-[var(--color-border)] pt-4">
            <label className="flex items-start gap-2 text-sm text-[var(--color-fg)]">
              <input
                type="checkbox"
                className="mt-0.5 h-4 w-4 accent-[#6366f1]"
                checked={sendInvitation}
                onChange={(e) => setSendInvitation(e.target.checked)}
              />
              <span>
                Email an invitation when assigning
                <span className="block text-xs text-[var(--color-fg-muted)]">
                  Sends each new assignee a link to start the practice.
                </span>
              </span>
            </label>
            {sendInvitation && (
              <Input
                label="Invitation URL"
                value={invitationUrl}
                onChange={(e) => setInvitationUrl(e.target.value)}
                placeholder="https://app.example.com/practice/{id}"
              />
            )}
            <div className="flex justify-end">
              <Button
                leftIcon={
                  sendInvitation ? (
                    <Send className="h-4 w-4" />
                  ) : (
                    <UserPlus className="h-4 w-4" />
                  )
                }
                onClick={handleAssign}
                loading={applying}
                disabled={pickedUsers.length === 0 && pickedGroups.length === 0}
              >
                {sendInvitation ? 'Assign & invite' : 'Assign'}
              </Button>
            </div>
          </div>
        </Card>

        {/* Current assignments */}
        <Card>
          <CardHeader
            title={`Current assignments${assignments.length ? ` · ${assignments.length}` : ''}`}
            description="Everyone currently allowed to take this practice."
          />
          <div className="mt-3 max-h-[480px] overflow-y-auto">
            {loading ? (
              <div className="flex flex-col gap-2">
                {Array.from({ length: 4 }).map((_, i) => (
                  <Skeleton key={i} className="h-12" />
                ))}
              </div>
            ) : assignments.length === 0 ? (
              <div className="text-sm text-[var(--color-fg-muted)] py-8 text-center">
                Nobody is assigned yet. Pick users or a group on the left to get started.
              </div>
            ) : (
              <ul className="divide-y divide-[var(--color-border)]">
                {assignments.map((a) => (
                  <li
                    key={a.assignment_id}
                    className="flex items-center gap-3 py-2"
                  >
                    <div className="h-8 w-8 shrink-0 rounded-full bg-gradient-to-br from-[#6366f1] to-[#a855f7] grid place-items-center text-[11px] font-semibold text-white">
                      {initials(
                        a.user?.full_name || a.user?.username || a.user_id.slice(0, 2),
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-sm text-[var(--color-fg)] truncate">
                        {a.user?.full_name || a.user?.username || a.user_id}
                      </div>
                      <div className="text-[11px] text-[var(--color-fg-subtle)]">
                        Assigned {formatRelative(a.assigned_at)}
                      </div>
                    </div>
                    {a.is_completed ? (
                      <Badge tone="success">
                        <CheckCircle2 className="h-3 w-3 mr-1" />
                        Done
                      </Badge>
                    ) : (
                      <Badge tone="muted">Pending</Badge>
                    )}
                    {typeof a.score === 'number' && (
                      <span className="text-xs text-[var(--color-fg-muted)] tabular-nums w-12 text-right">
                        {Math.round(a.score <= 1 ? a.score * 100 : a.score)}%
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => setRemoveTarget(a)}
                      className="text-[var(--color-fg-subtle)] hover:text-[var(--color-danger-fg)] p-1.5 rounded-md hover:bg-[var(--color-danger-soft)]"
                      aria-label="Remove assignment"
                      title="Remove assignment"
                    >
                      <UserMinus className="h-4 w-4" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </Card>
      </div>

      <ConfirmDialog
        open={Boolean(removeTarget)}
        title="Remove assignment"
        description={
          <p>
            Remove{' '}
            <span className="text-[var(--color-fg)] font-medium">
              {removeTarget?.user?.full_name ||
                removeTarget?.user?.username ||
                removeTarget?.user_id}
            </span>{' '}
            from this practice? Their in-flight session will be cancelled.
          </p>
        }
        destructive
        confirmLabel="Remove"
        loading={applying}
        onConfirm={async () => {
          if (!removeTarget) return;
          try {
            await handleRemove(removeTarget);
            setRemoveTarget(null);
          } catch {
            /* error toasted upstream */
          }
        }}
        onCancel={() => setRemoveTarget(null)}
      />
    </div>
  );
}

function Stat({ label, value }: { label: string; value: number | string }) {
  return (
    <div className="glass rounded-xl p-4">
      <p className="text-[11px] uppercase tracking-wider text-[var(--color-fg-subtle)]">{label}</p>
      <p className="font-display text-2xl text-[var(--color-fg)] mt-1">{value}</p>
    </div>
  );
}
