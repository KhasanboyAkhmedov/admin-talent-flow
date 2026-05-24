import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import {
  ArrowLeft,
  Briefcase,
  Lock,
  Mail,
  Pencil,
  Phone,
  Save,
  ShieldAlert,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Tabs } from '../components/ui/Tabs';
import { Table } from '../components/ui/Table';
import { Badge, StatusBadge } from '../components/ui/Badge';
import { Skeleton } from '../components/ui/Skeleton';
import { Input } from '../components/ui/Input';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import {
  useCompany,
  useCompanyUsers,
  useCompanyVacancies,
  useDeleteCompany,
  useUpdateCompany,
} from '../hooks/useCompanies';
import { useAuth } from '../contexts/AuthContext';
import { apiErrorMessage } from '../lib/api';
import { formatDate, formatInteger } from '../lib/utils';

const editSchema = z.object({
  name: z.string().trim().min(1, 'Name is required'),
  email: z.string().trim().email('Valid email').optional().or(z.literal('')),
  phone_number: z.string().trim().optional(),
  INN: z.string().trim().optional(),
});

type EditForm = z.infer<typeof editSchema>;

export default function CompanyDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const isSuperadmin = user?.role === 'SUPERADMIN';
  const company = useCompany(id);
  const updateCompany = useUpdateCompany();
  const deleteCompany = useDeleteCompany();
  const [tab, setTab] = useState<'users' | 'vacancies'>('users');
  const [editing, setEditing] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteConflict, setDeleteConflict] = useState<string | null>(null);
  const users = useCompanyUsers(tab === 'users' ? id : undefined, { limit: 50 });
  const vacancies = useCompanyVacancies(tab === 'vacancies' ? id : undefined, { limit: 50 });

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isDirty },
  } = useForm<EditForm>({
    resolver: zodResolver(editSchema),
    defaultValues: { name: '', email: '', phone_number: '', INN: '' },
  });

  // Seed the edit form when the company data lands or when entering edit mode.
  useEffect(() => {
    if (!company.data) return;
    reset({
      name: company.data.name,
      email: company.data.email ?? '',
      phone_number: company.data.phone_number ?? '',
      INN: company.data.INN ?? '',
    });
  }, [company.data, editing, reset]);

  const onSave = handleSubmit(async (values) => {
    if (!id) return;
    try {
      await updateCompany.mutateAsync({
        id,
        data: {
          name: values.name,
          email: values.email || undefined,
          phone_number: values.phone_number || undefined,
          INN: values.INN || undefined,
        },
      });
      toast.success('Company updated');
      setEditing(false);
    } catch (err) {
      toast.error(apiErrorMessage(err));
    }
  });

  return (
    <div className="flex flex-col gap-6">
      <div>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => navigate(-1)}
          leftIcon={<ArrowLeft className="h-4 w-4" />}
        >
          Back
        </Button>
      </div>

      <Card>
        {company.isLoading ? (
          <div className="flex gap-4 items-center">
            <Skeleton className="h-14 w-14 rounded-2xl" />
            <div className="flex-1">
              <Skeleton className="h-5" width="40%" />
              <Skeleton className="h-3 mt-2" width="60%" />
            </div>
          </div>
        ) : !company.data ? (
          <p className="text-[var(--color-fg-muted)]">Company not found.</p>
        ) : editing ? (
          <form className="flex flex-col gap-4" onSubmit={onSave} noValidate>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Input label="Name *" error={errors.name?.message} {...register('name')} />
              <Input
                label="Email"
                type="email"
                error={errors.email?.message}
                {...register('email')}
              />
              <Input label="Phone" {...register('phone_number')} />
              <Input label="INN" hint="Tax identification number" {...register('INN')} />
            </div>
            <div className="flex justify-end gap-2">
              <Button
                variant="secondary"
                type="button"
                leftIcon={<X className="h-4 w-4" />}
                onClick={() => setEditing(false)}
                disabled={updateCompany.isPending}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                loading={updateCompany.isPending}
                disabled={!isDirty}
                leftIcon={<Save className="h-4 w-4" />}
              >
                Save changes
              </Button>
            </div>
          </form>
        ) : (
          <div className="flex flex-wrap gap-4 items-center">
            <div className="h-14 w-14 rounded-2xl bg-gradient-to-br from-[#6366f1] to-[#a855f7] grid place-items-center text-white font-display text-xl">
              {company.data.name.slice(0, 2).toUpperCase()}
            </div>
            <div className="flex-1 min-w-[200px]">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-display text-2xl text-[var(--color-fg)]">{company.data.name}</h2>
                {!isSuperadmin && (
                  <span className="inline-flex items-center gap-1 text-[11px] text-[var(--color-fg-muted)]">
                    <Lock className="h-3 w-3" /> Read-only
                  </span>
                )}
              </div>
              <div className="text-sm text-[var(--color-fg-muted)] mt-1 flex flex-wrap gap-x-4 gap-y-1">
                {company.data.email && (
                  <span className="inline-flex items-center gap-1.5">
                    <Mail className="h-3.5 w-3.5" /> {company.data.email}
                  </span>
                )}
                {company.data.phone_number && (
                  <span className="inline-flex items-center gap-1.5">
                    <Phone className="h-3.5 w-3.5" /> {company.data.phone_number}
                  </span>
                )}
                {company.data.INN && <span>INN {company.data.INN}</span>}
              </div>
            </div>
            <div className="flex items-center gap-4">
              <Metric icon={Users} label="Users" value={company.data.user_count} />
              <Metric icon={Briefcase} label="Vacancies" value={company.data.vacancy_count} />
            </div>
            {isSuperadmin && (
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  variant="secondary"
                  leftIcon={<Pencil className="h-4 w-4" />}
                  onClick={() => setEditing(true)}
                >
                  Edit
                </Button>
                <Button
                  variant="danger"
                  leftIcon={<Trash2 className="h-4 w-4" />}
                  onClick={() => {
                    setDeleteConflict(null);
                    setDeleteOpen(true);
                  }}
                >
                  Delete
                </Button>
              </div>
            )}
          </div>
        )}
      </Card>

      <ConfirmDialog
        open={deleteOpen}
        title="Delete company"
        description={
          <div className="space-y-2">
            <p>
              Permanently delete{' '}
              <span className="text-[var(--color-fg)] font-medium">{company.data?.name}</span>?
              This cannot be undone.
            </p>
            {deleteConflict && (
              <div className="rounded-lg border border-[color:var(--color-warning)]/30 bg-[var(--color-warning-soft)] px-3 py-2 text-xs text-[var(--color-warning-fg)]">
                <div className="flex items-start gap-2">
                  <ShieldAlert className="h-4 w-4 mt-0.5 shrink-0" />
                  <div>
                    <div className="font-medium">Blocked by related records</div>
                    <div>{deleteConflict}</div>
                    <div className="mt-1">
                      Confirming again will <strong>force delete</strong> and cascade related users
                      and vacancies.
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        }
        destructive
        confirmLabel={deleteConflict ? 'Force delete' : 'Delete'}
        loading={deleteCompany.isPending}
        onConfirm={async () => {
          if (!id) return;
          try {
            const result = await deleteCompany.mutateAsync({
              id,
              force: Boolean(deleteConflict),
            });
            if (!result.deleted) {
              setDeleteConflict(result.conflict ?? 'This company has linked records.');
              return;
            }
            toast.success('Company deleted');
            navigate('/admin/companies');
          } catch (err) {
            toast.error(apiErrorMessage(err));
          }
        }}
        onCancel={() => {
          setDeleteOpen(false);
          setDeleteConflict(null);
        }}
      />

      <Card padding="none">
        <Tabs
          tabs={[
            { key: 'users', label: 'Users', count: company.data?.user_count },
            { key: 'vacancies', label: 'Vacancies', count: company.data?.vacancy_count },
          ]}
          active={tab}
          onChange={(k) => setTab(k as typeof tab)}
          className="px-4"
        />
        <div className="p-4">
          {tab === 'users' ? (
            <Table
              data={users.data?.items ?? []}
              rowKey={(u) => u.id}
              loading={users.isLoading}
              columns={[
                {
                  key: 'name',
                  header: 'Name',
                  cell: (u) => (
                    <span className="text-[var(--color-fg)]">{u.full_name || `${u.name} ${u.surname}`}</span>
                  ),
                },
                {
                  key: 'username',
                  header: 'Username',
                  cell: (u) => <span className="text-[var(--color-fg-muted)]">@{u.username}</span>,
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
                      <span className="text-[var(--color-fg-subtle)]">—</span>
                    ),
                },
              ]}
            />
          ) : (
            <Table
              data={vacancies.data?.items ?? []}
              rowKey={(v) => v.id}
              loading={vacancies.isLoading}
              columns={[
                {
                  key: 'job_name',
                  header: 'Job',
                  cell: (v) => <span className="text-[var(--color-fg)]">{v.job_name}</span>,
                },
                {
                  key: 'tag',
                  header: 'Tag',
                  cell: (v) => <Badge tone="accent">{v.tag}</Badge>,
                },
                {
                  key: 'status',
                  header: 'Status',
                  cell: (v) =>
                    v.status ? <StatusBadge status={v.status} /> : (
                      <span className="text-[var(--color-fg-subtle)]">—</span>
                    ),
                },
                {
                  key: 'dates',
                  header: 'Dates',
                  cell: (v) => (
                    <span className="text-[var(--color-fg-muted)] text-xs">
                      {formatDate(v.start_date)} → {formatDate(v.end_date)}
                    </span>
                  ),
                },
                {
                  key: 'candidates',
                  header: 'Candidates',
                  cell: (v) => (
                    <span className="text-[var(--color-fg)]">{formatInteger(v.candidate_count)}</span>
                  ),
                },
              ]}
            />
          )}
        </div>
      </Card>
    </div>
  );
}

function Metric({
  icon: Icon,
  label,
  value,
}: {
  icon: typeof Users;
  label: string;
  value?: number;
}) {
  return (
    <div className="flex items-center gap-2">
      <div className="h-9 w-9 rounded-lg bg-[var(--color-accent-soft)] grid place-items-center">
        <Icon className="h-4 w-4 text-[var(--color-accent-fg)]" />
      </div>
      <div>
        <div className="font-display text-base text-[var(--color-fg)]">{formatInteger(value)}</div>
        <div className="text-[10px] uppercase tracking-wider text-[var(--color-fg-subtle)]">{label}</div>
      </div>
    </div>
  );
}
