import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Building2, Plus, Trash2 } from 'lucide-react';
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
} from '../hooks/useCompanies';
import { apiErrorMessage } from '../lib/api';
import type { CompanyCreate, CompanyOut } from '../types/api';

const PAGE_SIZE = 12;

const companySchema = z.object({
  name: z.string().trim().min(1, 'Name is required'),
  email: z.string().trim().email('Valid email').optional().or(z.literal('')),
  phone_number: z.string().trim().optional(),
  INN: z.string().trim().optional(),
});

type CompanyForm = z.infer<typeof companySchema>;

export default function CompaniesPage() {
  const [search, setSearch] = useState('');
  const [offset, setOffset] = useState(0);
  const [createOpen, setCreateOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<CompanyOut | null>(null);

  const params = useMemo(
    () => ({ search: search || undefined, offset, limit: PAGE_SIZE }),
    [search, offset],
  );
  const companies = useCompanies(params);
  const createCompany = useCreateCompany();
  const deleteCompany = useDeleteCompany();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<CompanyForm>({ resolver: zodResolver(companySchema) });

  const handleCreate = handleSubmit(async (values) => {
    try {
      const payload: CompanyCreate = {
        name: values.name,
        email: values.email || undefined,
        phone_number: values.phone_number || undefined,
        INN: values.INN || undefined,
      };
      await createCompany.mutateAsync(payload);
      toast.success(`Created ${values.name}`);
      setCreateOpen(false);
      reset();
    } catch (err) {
      toast.error(apiErrorMessage(err));
    }
  });

  const items = companies.data?.items ?? [];

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="Organizations"
        title="Companies"
        description="Hiring partners and their candidate pipelines."
        actions={
          <Button leftIcon={<Plus className="h-4 w-4" />} onClick={() => setCreateOpen(true)}>
            Add company
          </Button>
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
            description="Add a company to start associating users and vacancies."
            action={
              <Button onClick={() => setCreateOpen(true)} leftIcon={<Plus className="h-4 w-4" />}>
                Add company
              </Button>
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
                    <p className="font-display text-base text-white group-hover:text-[#a5b4fc] truncate transition-colors">
                      {c.name}
                    </p>
                    {c.INN && (
                      <p className="text-[11px] text-[#6b7280]">INN {c.INN}</p>
                    )}
                  </div>
                </Link>
                <button
                  className="text-[#6b7280] hover:text-[#fb7185] p-1.5 rounded-md hover:bg-[var(--color-danger-soft)]"
                  onClick={() => setDeleteTarget(c)}
                  aria-label="Delete"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
              <div className="text-xs text-[#9ca3af] space-y-1 mb-3">
                {c.email && <div>{c.email}</div>}
                {c.phone_number && <div>{c.phone_number}</div>}
              </div>
              <div className="mt-auto grid grid-cols-3 gap-2 text-center pt-3 border-t border-[rgba(255,255,255,0.06)]">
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

      <Modal
        open={createOpen}
        onClose={() => {
          setCreateOpen(false);
          reset();
        }}
        title="Add company"
        size="md"
      >
        <form onSubmit={handleCreate} className="flex flex-col gap-4">
          <Input label="Name *" error={errors.name?.message} {...register('name')} />
          <Input label="Email" type="email" error={errors.email?.message} {...register('email')} />
          <Input label="Phone" {...register('phone_number')} />
          <Input label="INN" {...register('INN')} />
          <div className="flex justify-end gap-2 mt-2">
            <Button
              variant="secondary"
              type="button"
              onClick={() => {
                setCreateOpen(false);
                reset();
              }}
              disabled={createCompany.isPending}
            >
              Cancel
            </Button>
            <Button type="submit" loading={createCompany.isPending}>
              Create
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete company"
        description={
          <p>
            Permanently delete{' '}
            <span className="text-white font-medium">{deleteTarget?.name}</span>?
          </p>
        }
        destructive
        confirmLabel="Delete"
        loading={deleteCompany.isPending}
        onConfirm={async () => {
          if (!deleteTarget) return;
          try {
            await deleteCompany.mutateAsync({ id: deleteTarget.id });
            toast.success('Company deleted');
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

function Stat({ label, value }: { label: string; value?: number }) {
  return (
    <div>
      <div className="font-display text-sm text-white">{value ?? '—'}</div>
      <div className="text-[10px] uppercase tracking-wider text-[#6b7280]">{label}</div>
    </div>
  );
}
