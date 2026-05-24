import { useEffect, useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import {
  ListPlus,
  Pencil,
  Trash2,
  UserMinus,
  UserPlus,
  Users2,
} from 'lucide-react';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { EmptyState } from '../components/ui/EmptyState';
import { Input } from '../components/ui/Input';
import { Modal } from '../components/ui/Modal';
import { PageHeader } from '../components/ui/PageHeader';
import { Skeleton } from '../components/ui/Skeleton';
import { UserPicker, type PickedUser } from '../components/ui/UserPicker';
import { useGroups } from '../hooks/useGroups';
import { useUpdateUser, useUsers } from '../hooks/useUsers';
import { apiErrorMessage } from '../lib/api';
import { formatInteger, initials } from '../lib/utils';
import type { AdminGroupStats, AdminUserOut } from '../types/api';

const groupSchema = z.object({
  group_name: z
    .string()
    .trim()
    .min(2, 'At least 2 characters.')
    .max(50, 'Max 50 characters.')
    .regex(/^[A-Za-z0-9_\- .]+$/, 'Letters, numbers, dashes, underscores, dots, or spaces.'),
});

type GroupForm = z.infer<typeof groupSchema>;

type Dialog =
  | { kind: 'create' }
  | { kind: 'rename'; group: AdminGroupStats }
  | { kind: 'manage'; group: AdminGroupStats }
  | { kind: 'delete'; group: AdminGroupStats };

export default function GroupsPage() {
  const groups = useGroups();
  const [dialog, setDialog] = useState<Dialog | null>(null);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="Cohorts"
        title="Groups"
        description="Cohort-style buckets for bulk-assigning users to practices. Add a group, rename it, or curate its members below."
        actions={
          <Button
            leftIcon={<ListPlus className="h-4 w-4" />}
            onClick={() => setDialog({ kind: 'create' })}
          >
            New group
          </Button>
        }
      />

      {groups.isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <Card key={i}>
              <Skeleton className="h-4" width="60%" />
              <Skeleton className="h-8 mt-3" width="40%" />
            </Card>
          ))}
        </div>
      ) : (groups.data?.items?.length ?? 0) === 0 ? (
        <Card>
          <EmptyState
            icon={Users2}
            title="No groups yet"
            description="Create a group to bulk-assign users to practices and reporting cohorts."
            action={
              <Button
                leftIcon={<ListPlus className="h-4 w-4" />}
                onClick={() => setDialog({ kind: 'create' })}
              >
                New group
              </Button>
            }
          />
        </Card>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {(groups.data?.items ?? []).map((g) => (
            <Card key={g.group_name} hover className="flex flex-col">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-[11px] uppercase tracking-wider text-[var(--color-fg-subtle)]">
                    Group
                  </p>
                  <p className="font-display text-lg text-[var(--color-fg)] mt-1 truncate">
                    {g.group_name}
                  </p>
                </div>
                <div className="h-9 w-9 rounded-xl bg-[var(--color-accent-soft)] grid place-items-center shrink-0">
                  <Users2 className="h-4 w-4 text-[var(--color-accent-fg)]" />
                </div>
              </div>

              <p className="font-display text-2xl text-[var(--color-fg)] mt-3">
                {formatInteger(g.user_count)}
              </p>
              <p className="text-xs text-[var(--color-fg-subtle)]">users</p>

              <div className="mt-4 pt-3 border-t border-[var(--color-border)] flex flex-wrap gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  leftIcon={<UserPlus className="h-3.5 w-3.5" />}
                  onClick={() => setDialog({ kind: 'manage', group: g })}
                >
                  Manage
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  leftIcon={<Pencil className="h-3.5 w-3.5" />}
                  onClick={() => setDialog({ kind: 'rename', group: g })}
                >
                  Rename
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  className="ml-auto text-[var(--color-fg-subtle)] hover:text-[var(--color-danger-fg)]"
                  leftIcon={<Trash2 className="h-3.5 w-3.5" />}
                  onClick={() => setDialog({ kind: 'delete', group: g })}
                >
                  Delete
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      <GroupDialogs dialog={dialog} onClose={() => setDialog(null)} />
    </div>
  );
}

function GroupDialogs({ dialog, onClose }: { dialog: Dialog | null; onClose: () => void }) {
  return (
    <>
      <CreateOrRenameModal
        mode={
          dialog?.kind === 'create'
            ? { kind: 'create' }
            : dialog?.kind === 'rename'
              ? { kind: 'rename', group: dialog.group }
              : null
        }
        onClose={onClose}
      />
      <ManageMembersModal
        group={dialog?.kind === 'manage' ? dialog.group : null}
        onClose={onClose}
      />
      <DeleteGroupDialog
        group={dialog?.kind === 'delete' ? dialog.group : null}
        onClose={onClose}
      />
    </>
  );
}

type CreateOrRenameMode =
  | { kind: 'create' }
  | { kind: 'rename'; group: AdminGroupStats };

function CreateOrRenameModal({
  mode,
  onClose,
}: {
  mode: CreateOrRenameMode | null;
  onClose: () => void;
}) {
  const isRename = mode?.kind === 'rename';
  const updateUser = useUpdateUser();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<GroupForm>({
    resolver: zodResolver(groupSchema),
    defaultValues: { group_name: '' },
  });

  // (Used for rename only — load every user in the group so we can re-tag them.)
  const members = useUsers({
    group_name: isRename ? mode.group.group_name : undefined,
    limit: 200,
  });

  // Used for create — pick initial members.
  const [initialMembers, setInitialMembers] = useState<PickedUser[]>([]);

  useEffect(() => {
    if (!mode) return;
    reset({ group_name: isRename ? mode.group.group_name : '' });
    setInitialMembers([]);
  }, [mode, isRename, reset]);

  const onSubmit = handleSubmit(async (values) => {
    try {
      if (isRename) {
        const list = members.data?.items ?? [];
        if (list.length === 0) {
          // Empty group — nothing to rename. Just close.
          toast.success(`Renamed to ${values.group_name}`);
          onClose();
          return;
        }
        await Promise.all(
          list.map((u) =>
            updateUser.mutateAsync({ id: u.id, data: { group_name: values.group_name } }),
          ),
        );
        toast.success(`Renamed group · ${list.length} member${list.length === 1 ? '' : 's'}`);
      } else {
        if (initialMembers.length === 0) {
          // Allow empty groups — the group name will show up as soon as a user
          // gets it. For UX clarity, warn but allow.
          toast.success(`Group "${values.group_name}" created. Add members anytime.`);
          onClose();
          return;
        }
        await Promise.all(
          initialMembers.map((u) =>
            updateUser.mutateAsync({ id: u.id, data: { group_name: values.group_name } }),
          ),
        );
        toast.success(
          `Created ${values.group_name} · ${initialMembers.length} member${initialMembers.length === 1 ? '' : 's'}`,
        );
      }
      onClose();
    } catch (err) {
      toast.error(apiErrorMessage(err));
    }
  });

  return (
    <Modal
      open={Boolean(mode)}
      onClose={() => {
        if (!isSubmitting) onClose();
      }}
      title={isRename ? `Rename ${mode.group.group_name}` : 'New group'}
      description={
        isRename
          ? 'Every member of this group will be re-tagged to the new name.'
          : 'Pick a name and optionally add initial members. You can manage members later.'
      }
      size="md"
    >
      <form className="flex flex-col gap-4" onSubmit={onSubmit} noValidate>
        <Input
          label="Group name"
          autoFocus
          error={errors.group_name?.message}
          {...register('group_name')}
        />

        {!isRename && (
          <div>
            <p className="text-xs font-medium text-[var(--color-fg-muted)] mb-2">
              Initial members (optional)
            </p>
            <UserPicker
              selectedUsers={initialMembers}
              selectedGroups={[]}
              onChangeUsers={setInitialMembers}
              onChangeGroups={() => undefined}
              showGroups={false}
              listHeight="220px"
            />
          </div>
        )}

        <div className="flex justify-end gap-2 pt-2">
          <Button variant="secondary" type="button" onClick={onClose} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button type="submit" loading={isSubmitting}>
            {isRename ? 'Save changes' : 'Create group'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

function ManageMembersModal({
  group,
  onClose,
}: {
  group: AdminGroupStats | null;
  onClose: () => void;
}) {
  const updateUser = useUpdateUser();
  const [picked, setPicked] = useState<PickedUser[]>([]);
  const [removeTarget, setRemoveTarget] = useState<AdminUserOut | null>(null);

  const members = useUsers({
    group_name: group?.group_name,
    limit: 200,
  });

  // Reset the "add" panel whenever we open the modal.
  useEffect(() => {
    setPicked([]);
    setRemoveTarget(null);
  }, [group?.group_name]);

  const memberIds = useMemo(
    () => new Set((members.data?.items ?? []).map((u) => u.id)),
    [members.data],
  );

  const handleAdd = async () => {
    if (!group || picked.length === 0) return;
    try {
      await Promise.all(
        picked.map((u) =>
          updateUser.mutateAsync({ id: u.id, data: { group_name: group.group_name } }),
        ),
      );
      toast.success(`Added ${picked.length} member${picked.length === 1 ? '' : 's'}`);
      setPicked([]);
    } catch (err) {
      toast.error(apiErrorMessage(err));
    }
  };

  const handleRemove = async (user: AdminUserOut) => {
    try {
      await updateUser.mutateAsync({ id: user.id, data: { group_name: null } });
      toast.success(`Removed ${user.full_name || user.username}`);
      setRemoveTarget(null);
    } catch (err) {
      toast.error(apiErrorMessage(err));
    }
  };

  return (
    <Modal
      open={Boolean(group)}
      onClose={onClose}
      title={group ? `Manage ${group.group_name}` : ''}
      description="Add new members or remove existing ones."
      size="lg"
    >
      {group && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="flex flex-col gap-3">
            <p className="text-xs font-medium text-[var(--color-fg-muted)]">Add members</p>
            <UserPicker
              selectedUsers={picked}
              selectedGroups={[]}
              onChangeUsers={setPicked}
              onChangeGroups={() => undefined}
              showGroups={false}
              excludeUserIds={[...memberIds]}
              listHeight="280px"
            />
            <div className="flex justify-end">
              <Button
                leftIcon={<UserPlus className="h-4 w-4" />}
                onClick={handleAdd}
                loading={updateUser.isPending}
                disabled={picked.length === 0}
              >
                Add {picked.length || ''} to group
              </Button>
            </div>
          </div>

          <div className="flex flex-col gap-3">
            <p className="text-xs font-medium text-[var(--color-fg-muted)]">
              Current members ({members.data?.total ?? 0})
            </p>
            <div className="border border-[var(--color-border)] rounded-lg max-h-[320px] overflow-y-auto divide-y divide-[var(--color-border)] bg-[var(--color-surface-1)]">
              {members.isLoading && !members.data ? (
                <div className="p-3 flex flex-col gap-2">
                  {Array.from({ length: 4 }).map((_, i) => (
                    <Skeleton key={i} className="h-10" />
                  ))}
                </div>
              ) : (members.data?.items ?? []).length === 0 ? (
                <div className="p-6 text-center text-sm text-[var(--color-fg-muted)]">
                  No members yet. Add some from the left.
                </div>
              ) : (
                (members.data?.items ?? []).map((u) => (
                  <div key={u.id} className="flex items-center gap-3 px-3 py-2">
                    <div className="h-8 w-8 shrink-0 rounded-full bg-gradient-to-br from-[#6366f1] to-[#a855f7] grid place-items-center text-[11px] font-semibold text-white">
                      {initials(u.full_name || u.username)}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-sm text-[var(--color-fg)] truncate">
                        {u.full_name || u.username}
                      </div>
                      <div className="text-xs text-[var(--color-fg-subtle)] truncate">
                        @{u.username}
                      </div>
                    </div>
                    <Badge tone={u.role === 'ADMIN' ? 'accent' : 'muted'}>{u.role}</Badge>
                    <button
                      type="button"
                      onClick={() => setRemoveTarget(u)}
                      className="text-[var(--color-fg-subtle)] hover:text-[var(--color-danger-fg)] p-1.5 rounded-md hover:bg-[var(--color-danger-soft)]"
                      aria-label="Remove from group"
                      title="Remove from group"
                    >
                      <UserMinus className="h-4 w-4" />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(removeTarget)}
        title="Remove from group"
        description={
          <p>
            Remove{' '}
            <span className="text-[var(--color-fg)] font-medium">
              {removeTarget?.full_name || removeTarget?.username}
            </span>{' '}
            from <span className="text-[var(--color-fg)] font-medium">{group?.group_name}</span>?
            They keep their account; only the group tag is cleared.
          </p>
        }
        destructive
        confirmLabel="Remove"
        loading={updateUser.isPending}
        onConfirm={async () => {
          if (removeTarget) await handleRemove(removeTarget);
        }}
        onCancel={() => setRemoveTarget(null)}
      />
    </Modal>
  );
}

function DeleteGroupDialog({
  group,
  onClose,
}: {
  group: AdminGroupStats | null;
  onClose: () => void;
}) {
  const updateUser = useUpdateUser();
  const members = useUsers({
    group_name: group?.group_name,
    limit: 200,
  });
  const [loading, setLoading] = useState(false);

  const handleDelete = async () => {
    if (!group) return;
    const list = members.data?.items ?? [];
    setLoading(true);
    try {
      await Promise.all(
        list.map((u) => updateUser.mutateAsync({ id: u.id, data: { group_name: null } })),
      );
      toast.success(`Deleted group · cleared from ${list.length} user${list.length === 1 ? '' : 's'}`);
      onClose();
    } catch (err) {
      toast.error(apiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <ConfirmDialog
      open={Boolean(group)}
      title="Delete group"
      description={
        <p>
          Delete <span className="text-[var(--color-fg)] font-medium">{group?.group_name}</span>?
          This clears the group tag from{' '}
          <span className="text-[var(--color-fg)] font-medium">{members.data?.total ?? 0}</span>{' '}
          user{members.data?.total === 1 ? '' : 's'}. Accounts and access remain intact.
        </p>
      }
      destructive
      confirmLabel="Delete group"
      loading={loading}
      onConfirm={handleDelete}
      onCancel={onClose}
    />
  );
}
