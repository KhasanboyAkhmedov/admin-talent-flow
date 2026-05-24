import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Building2, Lock, Pencil, Plus, ShieldAlert, Trash2 } from 'lucide-react';
import { Card } from '../components/ui/Card';
import { PageHeader } from '../components/ui/PageHeader';
import { Button } from '../components/ui/Button';
import { SearchInput } from '../components/ui/SearchInput';
import { Modal } from '../components/ui/Modal';
import { Input } from '../components/ui/Input';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { EmptyState } from '../components/ui/EmptyState';
import { Skeleton } from '../components/ui/Skeleton';
import { OffsetPagination } from '../components/ui/Pagination';
import {
  useCompanies,
  useCreateCompany,
  useDeleteCompany,
  useUpdateCompany,
} from '../hooks/useCompanies';
import { useAuth } from '../contexts/AuthContext';
import { apiErrorMessage } from '../lib/api';
import type { CompanyCreate, CompanyOut, CompanyUpdate } from '../types/api';

const PAGE_SIZE = 12;

const companySchema = z.object({
  name: z.string().trim().min(1, 'Name is required'),
  email: z.string().trim().email('Valid email').optional().or(z.literal('')),
  phone_number: z.string().trim().optional(),
  INN: z.string().trim().optional(),
});

type CompanyForm = z.infer<typeof companySchema>;

type Mode = { kind: 'create' } | { kind: 'edit'; company: CompanyOut };

export default function CompaniesPage() {
  const { user } = useAuth();
  const isSuperadmin = user?.role === 'SUPERADMIN';

  const [search, setSearch] = useState('');
  const [offset, setOffset] = useState(0);
  const [mode, setMode] = useState<Mode | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<CompanyOut | null>(null);
  const [deleteConflict, setDeleteConflict] = useState<string | null>(null);

  const params = useMemo(
    () => ({ search: search || undefined, offset, limit: PAGE_SIZE }),
    [search, offset],
  );
  const companies = useCompanies(params);
  const createCompany = useCreateCompany();
  const updateCompany = useUpdateCompany();
  const deleteCompany = useDeleteCompany();

  const items = companies.data?.items ?? [];

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="Organizations"
        title="Companies"
        description={
          isSuperadmin
            ? 'Create, edit, and delete every hiring organization in TalentFlow.'
            : 'Hiring partners and their candidate pipelines. Superadmins can manage this list.'
        }
        actions={
          isSuperadmin ? (
            <Button leftIcon={<Plus className="h-4 w-4" />} onClick={() => setMode({ kind: 'create' })}>
              New company
            </Button>
          ) : (
            <span className="inline-flex items-center gap-2 text-xs text-[var(--color-fg-muted)]">
              <Lock className="h-3.5 w-3.5" />
              Read-only · {user?.role ?? 'USER'}
            </span>
          )
        }
      />

      <div className="flex flex-wrap items-center gap-3">
        <div className="flex-1 min-w-[240px] max-w-md">
          <SearchInput
            placeholder="Search companies"
            value={search}
            onDebouncedChange={(v) => {
              setSearch(v);
              setOffset(0);
            }}
          />
        </div>
      </div>

      {companies.isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <Card key={i}>
              <Skeleton className="h-4" width="60%" />
              <Skeleton className="h-3 mt-3" width="80%" />
              <Skeleton className="h-3 mt-2" width="40%" />
            </Card>
          ))}
        </div>
      ) : items.length === 0 ? (
        <Card>
          <EmptyState
            icon={Building2}
            title="No companies yet"
            description={
              isSuperadmin
                ? 'Add a company to start associating users and vacancies.'
                : 'No companies match your search. Ask a superadmin to add one.'
            }
            action={
              isSuperadmin ? (
                <Button
                  onClick={() => setMode({ kind: 'create' })}
                  leftIcon={<Plus className="h-4 w-4" />}
                >
                  New company
                </Button>
              ) : undefined
            }
          />
        </Card>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {items.map((c) => (
            <Card key={c.id} hover className="flex flex-col">
              <div className="flex items-start justify-between gap-3 mb-3">
                <Link
                  to={`/admin/companies/${c.id}`}
                  className="flex items-center gap-3 group flex-1 min-w-0"
                >
                  <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-[#6366f1] to-[#a855f7] grid place-items-center text-white font-semibold shrink-0">
                    {c.name.slice(0, 2).toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <p className="font-display text-base text-[var(--color-fg)] group-hover:text-[var(--color-accent-fg)] truncate transition-colors">
                      {c.name}
                    </p>
                    {c.INN && (
                      <p className="text-[11px] text-[var(--color-fg-subtle)]">INN {c.INN}</p>
                    )}
                  </div>
                </Link>
                {isSuperadmin && (
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      className="text-[var(--color-fg-subtle)] hover:text-[var(--color-fg)] p-1.5 rounded-md hover:bg-[var(--color-surface-2)]"
                      onClick={() => setMode({ kind: 'edit', company: c })}
                      aria-label="Edit"
                      title="Edit"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      className="text-[var(--color-fg-subtle)] hover:text-[var(--color-danger-fg)] p-1.5 rounded-md hover:bg-[var(--color-danger-soft)]"
                      onClick={() => {
                        setDeleteTarget(c);
                        setDeleteConflict(null);
                      }}
                      aria-label="Delete"
                      title="Delete"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                )}
              </div>
              <div className="text-xs text-[var(--color-fg-muted)] space-y-1 mb-3">
                {c.email && <div>{c.email}</div>}
                {c.phone_number && <div>{c.phone_number}</div>}
              </div>
              <div className="mt-auto grid grid-cols-3 gap-2 text-center pt-3 border-t border-[var(--color-border)]">
                <Stat label="Users" value={c.user_count} />
                <Stat label="Vacancies" value={c.vacancy_count} />
                <Stat label="Candidates" value={c.candidate_count} />
              </div>
            </Card>
          ))}
        </div>
      )}

      {companies.data && companies.data.total > PAGE_SIZE && (
        <OffsetPagination
          offset={companies.data.offset ?? offset}
          limit={companies.data.limit ?? PAGE_SIZE}
          total={companies.data.total ?? 0}
          onChange={setOffset}
        />
      )}

      <CompanyFormModal
        mode={mode}
        onClose={() => setMode(null)}
        onCreate={async (payload) => {
          await createCompany.mutateAsync(payload);
          toast.success(`Created ${payload.name}`);
        }}
        onUpdate={async (id, payload) => {
          await updateCompany.mutateAsync({ id, data: payload });
          toast.success('Company updated');
        }}
        creating={createCompany.isPending}
        updating={updateCompany.isPending}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete company"
        description={
          <div className="space-y-2">
            <p>
              Permanently delete{' '}
              <span className="text-[var(--color-fg)] font-medium">{deleteTarget?.name}</span>?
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
          if (!deleteTarget) return;
          try {
            const result = await deleteCompany.mutateAsync({
              id: deleteTarget.id,
              force: Boolean(deleteConflict),
            });
            if (!result.deleted) {
              setDeleteConflict(result.conflict ?? 'This company has linked records.');
              return;
            }
            toast.success(`Deleted ${deleteTarget.name}`);
            setDeleteTarget(null);
            setDeleteConflict(null);
          } catch (err) {
            toast.error(apiErrorMessage(err));
          }
        }}
        onCancel={() => {
          setDeleteTarget(null);
          setDeleteConflict(null);
        }}
      />
    </div>
  );
}

function CompanyFormModal({
  mode,
  onClose,
  onCreate,
  onUpdate,
  creating,
  updating,
}: {
  mode: Mode | null;
  onClose: () => void;
  onCreate: (payload: CompanyCreate) => Promise<void>;
  onUpdate: (id: string, payload: CompanyUpdate) => Promise<void>;
  creating: boolean;
  updating: boolean;
}) {
  const isEdit = mode?.kind === 'edit';
  const initial = isEdit ? mode.company : undefined;

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isDirty },
  } = useForm<CompanyForm>({
    resolver: zodResolver(companySchema),
    defaultValues: {
      name: initial?.name ?? '',
      email: initial?.email ?? '',
      phone_number: initial?.phone_number ?? '',
      INN: initial?.INN ?? '',
    },
  });

  // Reset whenever the target company changes.
  useEffect(() => {
    if (!mode) return;
    if (mode.kind === 'edit') {
      const c = mode.company;
      reset({
        name: c.name,
        email: c.email ?? '',
        phone_number: c.phone_number ?? '',
        INN: c.INN ?? '',
      });
    } else {
      reset({ name: '', email: '', phone_number: '', INN: '' });
    }
  }, [mode, reset]);

  const submitting = creating || updating;

  return (
    <Modal
      open={Boolean(mode)}
      onClose={() => {
        if (!submitting) onClose();
      }}
      title={isEdit ? 'Edit company' : 'New company'}
      description={
        isEdit
          ? 'Update this company\u2019s profile, contact info, and tax id.'
          : 'Add a new hiring organization. You can edit any of these fields later.'
      }
      size="md"
    >
      <form
        className="flex flex-col gap-4"
        onSubmit={handleSubmit(async (values) => {
          const payload = {
            name: values.name,
            email: values.email || undefined,
            phone_number: values.phone_number || undefined,
            INN: values.INN || undefined,
          };
          try {
            if (isEdit && initial) {
              await onUpdate(initial.id, payload);
            } else {
              await onCreate(payload);
            }
            onClose();
          } catch (err) {
            toast.error(apiErrorMessage(err));
          }
        })}
        noValidate
      >
        <Input label="Name *" error={errors.name?.message} {...register('name')} />
        <Input label="Email" type="email" error={errors.email?.message} {...register('email')} />
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Input label="Phone" {...register('phone_number')} />
          <Input label="INN" hint="Tax identification number" {...register('INN')} />
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <Button variant="secondary" type="button" onClick={onClose} disabled={submitting}>
            Cancel
          </Button>
          <Button type="submit" loading={submitting} disabled={isEdit && !isDirty}>
            {isEdit ? 'Save changes' : 'Create company'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

function Stat({ label, value }: { label: string; value?: number }) {
  return (
    <div>
      <div className="font-display text-sm text-[var(--color-fg)]">{value ?? '—'}</div>
      <div className="text-[10px] uppercase tracking-wider text-[var(--color-fg-subtle)]">{label}</div>
    </div>
  );
}
