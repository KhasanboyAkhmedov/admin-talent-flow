import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { ArrowLeft, Mail, Send } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Card, CardHeader } from '../components/ui/Card';
import { Tabs } from '../components/ui/Tabs';
import { Badge } from '../components/ui/Badge';
import { Skeleton } from '../components/ui/Skeleton';
import { Table } from '../components/ui/Table';
import { Modal } from '../components/ui/Modal';
import { Input, Textarea } from '../components/ui/Input';
import {
  usePractice,
  usePracticeAssignments,
  usePracticeQuestions,
  useSendInvitations,
  useUpdateAssignments,
} from '../hooks/usePractices';
import { formatDateTime, formatRelative, clampString } from '../lib/utils';
import { apiErrorMessage } from '../lib/api';

type Tab = 'overview' | 'questions' | 'assignments';

export default function PracticeDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const practice = usePractice(id);
  const [tab, setTab] = useState<Tab>('overview');
  const questions = usePracticeQuestions(tab === 'questions' ? id : undefined);
  const assignments = usePracticeAssignments(tab === 'assignments' ? id : undefined, {
    limit: 50,
  });
  const updateAssignments = useUpdateAssignments();
  const sendInvitations = useSendInvitations();
  const [manageOpen, setManageOpen] = useState(false);
  const [inviteOpen, setInviteOpen] = useState(false);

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
          <p className="text-[#9ca3af]">Practice not found.</p>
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
              <h2 className="font-display text-2xl text-white">{practice.data.title}</h2>
              {practice.data.description && (
                <p className="text-sm text-[#9ca3af] mt-2 max-w-2xl whitespace-pre-wrap">
                  {practice.data.description}
                </p>
              )}
              <div className="text-xs text-[#9ca3af] mt-4 flex flex-wrap gap-x-4 gap-y-1">
                <span>Duration: {practice.data.duration_minutes} min</span>
                <span>Deadline: {formatDateTime(practice.data.deadline)}</span>
                <span>Created {formatRelative(practice.data.created_at)}</span>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button
                variant="secondary"
                onClick={() => setManageOpen(true)}
                leftIcon={<Mail className="h-4 w-4" />}
              >
                Manage assignments
              </Button>
              <Button onClick={() => setInviteOpen(true)} leftIcon={<Send className="h-4 w-4" />}>
                Send invitations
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
              key: 'assignments',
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
                  cell: (q) => <span className="text-white">{clampString(q.text, 120)}</span>,
                },
                {
                  key: 'category',
                  header: 'Category',
                  cell: (q) =>
                    q.category ? <Badge tone="accent">{q.category}</Badge> : <span className="text-[#6b7280]">—</span>,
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

          {tab === 'assignments' && (
            <Table
              data={assignments.data?.items ?? []}
              rowKey={(a) => a.assignment_id}
              loading={assignments.isLoading}
              emptyState="No assignments yet."
              columns={[
                {
                  key: 'user',
                  header: 'User',
                  cell: (a) => (
                    <span className="text-white">
                      {a.user?.full_name || a.user?.username || a.user_id}
                    </span>
                  ),
                },
                {
                  key: 'assigned_at',
                  header: 'Assigned',
                  cell: (a) => (
                    <span className="text-xs text-[#9ca3af]">{formatRelative(a.assigned_at)}</span>
                  ),
                },
                {
                  key: 'status',
                  header: 'Status',
                  cell: (a) =>
                    a.is_completed ? (
                      <Badge tone="success">Completed</Badge>
                    ) : (
                      <Badge tone="warning">Pending</Badge>
                    ),
                },
                {
                  key: 'score',
                  header: 'Score',
                  cell: (a) =>
                    typeof a.score === 'number' ? (
                      <span className="text-white">
                        {Math.round(a.score <= 1 ? a.score * 100 : a.score)}%
                      </span>
                    ) : (
                      <span className="text-[#6b7280]">—</span>
                    ),
                },
              ]}
            />
          )}
        </div>
      </Card>

      {/* Manage Assignments Modal */}
      <Modal
        open={manageOpen}
        onClose={() => setManageOpen(false)}
        title="Manage assignments"
        description="Comma-separated user IDs or group names"
        size="lg"
      >
        <AssignmentForm
          loading={updateAssignments.isPending}
          onCancel={() => setManageOpen(false)}
          onSubmit={async (payload) => {
            if (!id) return;
            try {
              const result = await updateAssignments.mutateAsync({ id, data: payload });
              toast.success(
                `Added ${result.added} · removed ${result.removed} · invitations sent ${result.invitation_sent}`,
              );
              setManageOpen(false);
            } catch (err) {
              toast.error(apiErrorMessage(err));
            }
          }}
        />
      </Modal>

      {/* Send Invitations Modal */}
      <Modal
        open={inviteOpen}
        onClose={() => setInviteOpen(false)}
        title="Send invitations"
        size="md"
      >
        <InviteForm
          loading={sendInvitations.isPending}
          onCancel={() => setInviteOpen(false)}
          onSubmit={async (payload) => {
            if (!id) return;
            try {
              const result = await sendInvitations.mutateAsync({ id, data: payload });
              toast.success(
                `Targeted ${result.targeted}, sent ${result.sent}, failed ${result.failed}`,
              );
              setInviteOpen(false);
            } catch (err) {
              toast.error(apiErrorMessage(err));
            }
          }}
        />
      </Modal>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: number | string }) {
  return (
    <div className="glass rounded-xl p-4">
      <p className="text-[11px] uppercase tracking-wider text-[#6b7280]">{label}</p>
      <p className="font-display text-2xl text-white mt-1">{value}</p>
    </div>
  );
}

function csv(input: string) {
  return input
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

function AssignmentForm({
  onSubmit,
  onCancel,
  loading,
}: {
  onSubmit: (payload: {
    add_user_ids: string[];
    add_groups: string[];
    remove_user_ids: string[];
    remove_groups: string[];
    send_invitation?: boolean;
    invitation_url?: string;
  }) => Promise<void>;
  onCancel: () => void;
  loading: boolean;
}) {
  const [addUsers, setAddUsers] = useState('');
  const [addGroups, setAddGroups] = useState('');
  const [removeUsers, setRemoveUsers] = useState('');
  const [removeGroups, setRemoveGroups] = useState('');
  const [sendInvitation, setSendInvitation] = useState(false);
  const [invitationUrl, setInvitationUrl] = useState('');

  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Textarea
          label="Add user IDs"
          rows={2}
          value={addUsers}
          onChange={(e) => setAddUsers(e.target.value)}
          placeholder="uuid, uuid, …"
        />
        <Textarea
          label="Add groups"
          rows={2}
          value={addGroups}
          onChange={(e) => setAddGroups(e.target.value)}
          placeholder="Cohort-2024, Beta"
        />
        <Textarea
          label="Remove user IDs"
          rows={2}
          value={removeUsers}
          onChange={(e) => setRemoveUsers(e.target.value)}
        />
        <Textarea
          label="Remove groups"
          rows={2}
          value={removeGroups}
          onChange={(e) => setRemoveGroups(e.target.value)}
        />
      </div>
      <label className="flex items-center gap-2 text-sm text-[#cbd5e1]">
        <input
          type="checkbox"
          className="h-4 w-4 accent-[#6366f1]"
          checked={sendInvitation}
          onChange={(e) => setSendInvitation(e.target.checked)}
        />
        Send invitation emails on add
      </label>
      {sendInvitation && (
        <Input
          label="Invitation URL"
          value={invitationUrl}
          onChange={(e) => setInvitationUrl(e.target.value)}
          placeholder="https://app.example.com/practice/{id}"
        />
      )}
      <div className="flex justify-end gap-2 mt-2">
        <Button variant="secondary" onClick={onCancel} disabled={loading}>
          Cancel
        </Button>
        <Button
          loading={loading}
          onClick={() =>
            onSubmit({
              add_user_ids: csv(addUsers),
              add_groups: csv(addGroups),
              remove_user_ids: csv(removeUsers),
              remove_groups: csv(removeGroups),
              send_invitation: sendInvitation || undefined,
              invitation_url: invitationUrl || undefined,
            })
          }
        >
          Apply
        </Button>
      </div>
    </div>
  );
}

function InviteForm({
  onSubmit,
  onCancel,
  loading,
}: {
  onSubmit: (payload: {
    user_ids?: string[];
    groups?: string[];
    message?: string;
    invitation_url?: string;
  }) => Promise<void>;
  onCancel: () => void;
  loading: boolean;
}) {
  const [users, setUsers] = useState('');
  const [groups, setGroups] = useState('');
  const [message, setMessage] = useState('');
  const [url, setUrl] = useState('');

  return (
    <div className="flex flex-col gap-4">
      <Textarea
        label="User IDs"
        rows={2}
        value={users}
        onChange={(e) => setUsers(e.target.value)}
        placeholder="uuid, uuid, …"
      />
      <Textarea
        label="Groups"
        rows={2}
        value={groups}
        onChange={(e) => setGroups(e.target.value)}
      />
      <Textarea
        label="Custom message"
        rows={3}
        value={message}
        onChange={(e) => setMessage(e.target.value)}
      />
      <Input
        label="Frontend URL"
        value={url}
        onChange={(e) => setUrl(e.target.value)}
        placeholder="https://app.example.com/practice/{id}"
      />
      <div className="flex justify-end gap-2 mt-2">
        <Button variant="secondary" onClick={onCancel} disabled={loading}>
          Cancel
        </Button>
        <Button
          leftIcon={<Send className="h-4 w-4" />}
          loading={loading}
          onClick={() =>
            onSubmit({
              user_ids: csv(users).length > 0 ? csv(users) : undefined,
              groups: csv(groups).length > 0 ? csv(groups) : undefined,
              message: message || undefined,
              invitation_url: url || undefined,
            })
          }
        >
          Send invitations
        </Button>
      </div>
    </div>
  );
}
