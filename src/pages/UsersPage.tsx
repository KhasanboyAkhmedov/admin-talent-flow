import { useMemo, useState } from 'react';
import { toast } from 'sonner';
import { KeyRound, Plus, Trash2, Upload, UserPlus } from 'lucide-react';
import { PageHeader } from '../components/ui/PageHeader';
import { Card } from '../components/ui/Card';
import { Table } from '../components/ui/Table';
import { Badge, StatusBadge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { SearchInput } from '../components/ui/SearchInput';
import { Select } from '../components/ui/Select';
import { Input } from '../components/ui/Input';
import { Modal } from '../components/ui/Modal';
import { SlideOver } from '../components/ui/SlideOver';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { OffsetPagination } from '../components/ui/Pagination';
import { UserForm } from '../components/forms/UserForm';
import {
  useBulkCreateUsers,
  useCreateUser,
  useDeleteUser,
  useResetUserPassword,
  useUpdateUser,
  useUsers,
  type UsersListParams,
} from '../hooks/useUsers';
import { useCompanies } from '../hooks/useCompanies';
import { useGroups } from '../hooks/useGroups';
import type { AdminBulkUserCreate, AdminUserOut, Role } from '../types/api';
import { apiErrorMessage } from '../lib/api';
import { initials } from '../lib/utils';

const PAGE_SIZE = 20;

export default function UsersPage() {
  const [search, setSearch] = useState('');
  const [role, setRole] = useState<Role | ''>('');
  const [companyId, setCompanyId] = useState('');
  const [groupName, setGroupName] = useState('');
  const [offset, setOffset] = useState(0);
  const [selected, setSelected] = useState<AdminUserOut | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [bulkOpen, setBulkOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<AdminUserOut | null>(null);
  const [forceDelete, setForceDelete] = useState(false);

  const params = useMemo<UsersListParams>(
    () => ({
      search: search || undefined,
      role: role || undefined,
      company_id: companyId || undefined,
      group_name: groupName || undefined,
      offset,
      limit: PAGE_SIZE,
    }),
    [search, role, companyId, groupName, offset],
  );

  const users = useUsers(params);
  const companies = useCompanies({ limit: 100 });
  const groups = useGroups();
  const filtersActive = Boolean(search || role || companyId || groupName);
  const clearFilters = () => {
    setSearch('');
    setRole('');
    setCompanyId('');
    setGroupName('');
    setOffset(0);
  };
  const createUser = useCreateUser();
  const updateUser = useUpdateUser();
  const deleteUser = useDeleteUser();
  const resetPassword = useResetUserPassword();
  const bulkCreate = useBulkCreateUsers();

  const handleCreate = async (data: Parameters<typeof createUser.mutateAsync>[0]) => {
    try {
      const created = await createUser.mutateAsync(data);
      toast.success(
        created.password
          ? `Created ${created.username}. Password: ${created.password}`
          : `Created ${created.username}`,
      );
      setCreateOpen(false);
    } catch (err) {
      toast.error(apiErrorMessage(err, 'Could not create user.'));
    }
  };

  const handleUpdate = async (data: Parameters<typeof createUser.mutateAsync>[0]) => {
    if (!selected) return;
    try {
      const { username: _u, password: _p, ...rest } = data;
      await updateUser.mutateAsync({ id: selected.id, data: rest });
      toast.success('User updated');
      setSelected(null);
    } catch (err) {
      toast.error(apiErrorMessage(err, 'Could not update user.'));
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteUser.mutateAsync({ id: deleteTarget.id, force: forceDelete });
      toast.success(`Deleted ${deleteTarget.full_name || deleteTarget.username}`);
      setDeleteTarget(null);
      setForceDelete(false);
    } catch (err) {
      const message = apiErrorMessage(err);
      if (/conflict|409|associated/i.test(message)) {
        toast.error('Has linked records. Tick "force delete" to remove them too.');
      } else {
        toast.error(message);
      }
    }
  };

  const handleResetPassword = async () => {
    if (!selected) return;
    try {
      const result = await resetPassword.mutateAsync({ id: selected.id, data: {} });
      toast.success(
        result.new_password
          ? `New password for ${result.username}: ${result.new_password}`
          : 'Password reset link sent',
      );
    } catch (err) {
      toast.error(apiErrorMessage(err));
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="People"
        title="Users"
        description="Create accounts, assign roles, and manage company-scoped access."
        actions={
          <>
            <Button
              variant="secondary"
              leftIcon={<Upload className="h-4 w-4" />}
              onClick={() => setBulkOpen(true)}
            >
              Bulk import
            </Button>
            <Button leftIcon={<Plus className="h-4 w-4" />} onClick={() => setCreateOpen(true)}>
              Add user
            </Button>
          </>
        }
      />

      <Card>
        <div className="flex flex-wrap items-end gap-3 mb-4">
          <div className="flex-1 min-w-60">
            <SearchInput
              placeholder="Search by name, username, or email"
              value={search}
              onDebouncedChange={(v) => {
                setSearch(v);
                setOffset(0);
              }}
            />
          </div>
          <div className="w-full sm:w-40">
            <Select
              value={role}
              onChange={(e) => {
                setRole(e.target.value as Role | '');
                setOffset(0);
              }}
            >
              <option value="">All roles</option>
              <option value="USER">USER</option>
              <option value="ADMIN">ADMIN</option>
              <option value="SUPERADMIN">SUPERADMIN</option>
            </Select>
          </div>
          <div className="w-full sm:w-50">
            <Select
              value={companyId}
              onChange={(e) => {
                setCompanyId(e.target.value);
                setOffset(0);
              }}
            >
              <option value="">All companies</option>
              {(companies.data?.items ?? []).map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </Select>
          </div>
          <div className="w-full sm:w-40">
            <Select
              aria-label="Filter by group"
              value={groupName}
              onChange={(e) => {
                setGroupName(e.target.value);
                setOffset(0);
              }}
            >
              <option value="">All groups</option>
              {(groups.data?.items ?? []).map((g) => (
                <option key={g.group_name} value={g.group_name}>
                  {g.group_name} ({g.user_count})
                </option>
              ))}
            </Select>
          </div>
          {filtersActive && (
            <Button variant="ghost" onClick={clearFilters}>
              Clear
            </Button>
          )}
        </div>

        <Table
          data={users.data?.items ?? []}
          rowKey={(u) => u.id}
          loading={users.isLoading}
          onRowClick={(u) => setSelected(u)}
          emptyState="No users found. Adjust filters or add a user."
          columns={[
            {
              key: 'name',
              header: 'User',
              cell: (u) => (
                <div className="flex items-center gap-3">
                  <div className="h-9 w-9 rounded-full bg-linear-to-br from-[#6366f1] to-[#a855f7] grid place-items-center text-[11px] font-semibold text-white">
                    {initials(`${u.name} ${u.surname}`)}
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm text-(--color-fg) truncate">
                      {u.full_name || `${u.name} ${u.surname}`}
                    </div>
                    <div className="text-xs text-(--color-fg-subtle) truncate">@{u.username}</div>
                  </div>
                </div>
              ),
            },
            {
              key: 'email',
              header: 'Email',
              cell: (u) => <span className="text-sm text-(--color-fg-muted)">{u.email || '—'}</span>,
            },
            {
              key: 'role',
              header: 'Role',
              cell: (u) => <StatusBadge status={u.role} />,
            },
            {
              key: 'group',
              header: 'Group',
              cell: (u) =>
                u.group_name ? (
                  <Badge tone="muted">{u.group_name}</Badge>
                ) : (
                  <span className="text-(--color-fg-subtle)">—</span>
                ),
            },
            {
              key: 'company',
              header: 'Company',
              cell: (u) => (
                <span className="text-sm text-(--color-fg-soft)">{u.company?.name || '—'}</span>
              ),
            },
            {
              key: 'actions',
              header: '',
              headerClassName: 'w-12',
              cell: (u) => (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setDeleteTarget(u);
                  }}
                  className="text-(--color-fg-subtle) hover:text-(--color-danger-fg) p-1.5 rounded-md hover:bg-(--color-danger-soft)"
                  aria-label="Delete"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              ),
            },
          ]}
        />

        {users.data && (
          <OffsetPagination
            offset={users.data.offset ?? offset}
            limit={users.data.limit ?? PAGE_SIZE}
            total={users.data.total ?? 0}
            onChange={setOffset}
          />
        )}
      </Card>

      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Add user"
        description="Create an admin or candidate account."
        size="lg"
      >
        <UserForm
          onSubmit={handleCreate}
          onCancel={() => setCreateOpen(false)}
          loading={createUser.isPending}
        />
      </Modal>

      <SlideOver
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected ? `${selected.name} ${selected.surname}` : ''}
        description={selected ? `@${selected.username} · ${selected.role}` : undefined}
        width="md"
      >
        {selected && (
          <div className="flex flex-col gap-6">
            <UserForm
              defaultValues={{
                name: selected.name,
                surname: selected.surname,
                email: selected.email ?? '',
                age: selected.age ? String(selected.age) : '',
                role: selected.role,
                group_name: selected.group_name ?? '',
                company_id: selected.company_id ?? '',
              }}
              onSubmit={handleUpdate}
              onCancel={() => setSelected(null)}
              loading={updateUser.isPending}
            />
            <div className="border-t border-(--color-border) pt-5">
              <h3 className="font-display text-sm text-(--color-fg) mb-2">Account actions</h3>
              <div className="flex flex-wrap gap-2">
                <Button
                  variant="secondary"
                  leftIcon={<KeyRound className="h-4 w-4" />}
                  loading={resetPassword.isPending}
                  onClick={handleResetPassword}
                >
                  Reset password
                </Button>
                <Button
                  variant="danger"
                  leftIcon={<Trash2 className="h-4 w-4" />}
                  onClick={() => {
                    setDeleteTarget(selected);
                  }}
                >
                  Delete user
                </Button>
              </div>
            </div>
          </div>
        )}
      </SlideOver>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete user"
        description={
          <div className="space-y-3">
            <p>
              Permanently delete{' '}
              <span className="text-(--color-fg) font-medium">
                {deleteTarget?.full_name || deleteTarget?.username}
              </span>
              ? This cannot be undone.
            </p>
            <label className="flex items-center gap-2 text-xs text-(--color-fg-muted)">
              <input
                type="checkbox"
                checked={forceDelete}
                onChange={(e) => setForceDelete(e.target.checked)}
              />
              Force delete (removes associated records)
            </label>
          </div>
        }
        destructive
        confirmLabel="Delete user"
        loading={deleteUser.isPending}
        onConfirm={handleDelete}
        onCancel={() => {
          setDeleteTarget(null);
          setForceDelete(false);
        }}
      />

      <Modal
        open={bulkOpen}
        onClose={() => setBulkOpen(false)}
        title="Bulk import users"
        description="Paste a JSON array of users. Each item must include name, surname, and email."
        size="lg"
      >
        <BulkImportForm
          loading={bulkCreate.isPending}
          onCancel={() => setBulkOpen(false)}
          onSubmit={async (payload) => {
            try {
              const result = await bulkCreate.mutateAsync(payload);
              toast.success(
                `Created ${result.created_count}, existing ${result.existing_count}, failed ${result.failed_count}`,
              );
              setBulkOpen(false);
            } catch (err) {
              toast.error(apiErrorMessage(err));
            }
          }}
        />
      </Modal>
    </div>
  );
}

function BulkImportForm({
  onSubmit,
  onCancel,
  loading,
}: {
  onSubmit: (payload: AdminBulkUserCreate) => Promise<void>;
  onCancel: () => void;
  loading: boolean;
}) {
  const [raw, setRaw] = useState('[\n  { "name": "Jane", "surname": "Doe", "email": "jane@example.com" }\n]');
  const [defaultRole, setDefaultRole] = useState<Role>('USER');
  const [defaultGroup, setDefaultGroup] = useState('');
  const [error, setError] = useState<string | null>(null);

  const submit = async () => {
    setError(null);
    let users: Array<Record<string, unknown>>;
    try {
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) throw new Error('Expected a JSON array');
      users = parsed;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invalid JSON');
      return;
    }
    await onSubmit({
      users: users as unknown as AdminBulkUserCreate['users'],
      default_role: defaultRole,
      default_group: defaultGroup || undefined,
    });
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-2 gap-4">
        <Select
          label="Default role"
          value={defaultRole}
          onChange={(e) => setDefaultRole(e.target.value as Role)}
        >
          <option value="USER">USER</option>
          <option value="ADMIN">ADMIN</option>
          <option value="SUPERADMIN">SUPERADMIN</option>
        </Select>
        <Input
          label="Default group"
          value={defaultGroup}
          onChange={(e) => setDefaultGroup(e.target.value)}
          placeholder="Optional"
        />
      </div>
      <div>
        <label className="text-xs font-medium text-(--color-fg-muted)">Users (JSON array)</label>
        <textarea
          value={raw}
          onChange={(e) => setRaw(e.target.value)}
          rows={12}
          className="mt-1.5 w-full bg-(--color-surface-1) border border-(--color-border-strong) rounded-lg p-3 text-xs font-mono text-(--color-fg-soft) focus:outline-none focus:border-[#6366f1]"
        />
      </div>
      {error && (
        <p className="text-xs text-(--color-danger-fg) bg-(--color-danger-soft) border border-[rgba(244,63,94,0.25)] rounded-lg p-2">
          {error}
        </p>
      )}
      <div className="flex justify-end gap-2">
        <Button variant="secondary" onClick={onCancel} disabled={loading}>
          Cancel
        </Button>
        <Button onClick={submit} loading={loading} leftIcon={<UserPlus className="h-4 w-4" />}>
          Import users
        </Button>
      </div>
    </div>
  );
}
