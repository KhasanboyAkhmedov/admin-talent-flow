import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { Plus, Trash2 } from 'lucide-react';
import { PageHeader } from '../components/ui/PageHeader';
import { Card } from '../components/ui/Card';
import { Table } from '../components/ui/Table';
import { StatusBadge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { SearchInput } from '../components/ui/SearchInput';
import { Select } from '../components/ui/Select';
import { Modal } from '../components/ui/Modal';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { OffsetPagination } from '../components/ui/Pagination';
import { VacancyForm } from '../components/forms/VacancyForm';
import {
  useCreateVacancy,
  useDeleteVacancy,
  useVacancies,
  type VacanciesListParams,
} from '../hooks/useVacancies';
import { useCompanies } from '../hooks/useCompanies';
import type { AdminVacancyOut, VacancyStatus } from '../types/api';
import { apiErrorMessage } from '../lib/api';
import { formatDate, formatInteger } from '../lib/utils';

const PAGE_SIZE = 20;

export default function VacanciesPage() {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<VacancyStatus | ''>('');
  const [companyId, setCompanyId] = useState('');
  const [availability, setAvailability] = useState<'all' | 'true' | 'false'>('all');
  const [offset, setOffset] = useState(0);
  const [createOpen, setCreateOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<AdminVacancyOut | null>(null);

  const params = useMemo<VacanciesListParams>(
    () => ({
      search: search || undefined,
      status: status || undefined,
      company_id: companyId || undefined,
      is_available:
        availability === 'all' ? undefined : availability === 'true',
      offset,
      limit: PAGE_SIZE,
    }),
    [search, status, companyId, availability, offset],
  );

  const vacancies = useVacancies(params);
  const companies = useCompanies({ limit: 100 });
  const filtersActive = Boolean(search || status || companyId || availability !== 'all');
  const clearFilters = () => {
    setSearch('');
    setStatus('');
    setCompanyId('');
    setAvailability('all');
    setOffset(0);
  };
  const createVacancy = useCreateVacancy();
  const deleteVacancy = useDeleteVacancy();

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="Hiring"
        title="Vacancies"
        description="Open roles, hiring windows, and their candidate pipelines."
        actions={
          <Button leftIcon={<Plus className="h-4 w-4" />} onClick={() => setCreateOpen(true)}>
            New vacancy
          </Button>
        }
      />

      <Card>
        <div className="flex flex-wrap items-end gap-3 mb-4">
          <div className="w-full sm:flex-1 sm:min-w-[240px]">
            <SearchInput
              placeholder="Search vacancies"
              value={search}
              onDebouncedChange={(v) => {
                setSearch(v);
                setOffset(0);
              }}
            />
          </div>
          <div className="w-full sm:w-[140px]">
            <Select
              value={status}
              onChange={(e) => {
                setStatus(e.target.value as VacancyStatus | '');
                setOffset(0);
              }}
            >
              <option value="">All statuses</option>
              <option value="Open">Open</option>
              <option value="Upcoming">Upcoming</option>
              <option value="Expired">Expired</option>
              <option value="Closed">Closed</option>
            </Select>
          </div>
          <div className="w-full sm:w-[200px]">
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
          <div className="w-full sm:w-[160px]">
            <Select
              value={availability}
              onChange={(e) => {
                setAvailability(e.target.value as typeof availability);
                setOffset(0);
              }}
            >
              <option value="all">All</option>
              <option value="true">Available</option>
              <option value="false">Unavailable</option>
            </Select>
          </div>
          {filtersActive && (
            <Button variant="ghost" onClick={clearFilters}>
              Clear
            </Button>
          )}
        </div>

        <Table
          data={vacancies.data?.items ?? []}
          rowKey={(v) => v.id}
          loading={vacancies.isLoading}
          onRowClick={(v) => navigate(`/admin/vacancies/${v.id}`)}
          emptyState="No vacancies match these filters."
          columns={[
            {
              key: 'job',
              header: 'Vacancy',
              cell: (v) => (
                <div>
                  <div className="text-[var(--color-fg)]">{v.job_name}</div>
                  <div className="text-xs text-[var(--color-fg-subtle)] mt-0.5 truncate max-w-md">
                    {v.tag}
                  </div>
                </div>
              ),
            },
            {
              key: 'company',
              header: 'Company',
              cell: (v) => (
                <span className="text-[var(--color-fg-soft)]">{v.company?.name || '—'}</span>
              ),
            },
            {
              key: 'status',
              header: 'Status',
              cell: (v) =>
                v.status ? (
                  <StatusBadge status={v.status} />
                ) : (
                  <span className="text-[var(--color-fg-subtle)]">—</span>
                ),
            },
            {
              key: 'window',
              header: 'Hiring window',
              cell: (v) => (
                <span className="text-xs text-[var(--color-fg-muted)]">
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
            {
              key: 'actions',
              header: '',
              headerClassName: 'w-12',
              cell: (v) => (
                <button
                  type="button"
                  className="text-[var(--color-fg-subtle)] hover:text-[var(--color-danger-fg)] p-1.5 rounded-md hover:bg-[var(--color-danger-soft)]"
                  onClick={(e) => {
                    e.stopPropagation();
                    setDeleteTarget(v);
                  }}
                  aria-label="Delete"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              ),
            },
          ]}
        />

        {vacancies.data && (
          <OffsetPagination
            offset={vacancies.data.offset ?? offset}
            limit={vacancies.data.limit ?? PAGE_SIZE}
            total={vacancies.data.total ?? 0}
            onChange={setOffset}
          />
        )}
      </Card>

      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Create vacancy"
        size="lg"
      >
        <VacancyForm
          onSubmit={async (data) => {
            try {
              await createVacancy.mutateAsync(data);
              toast.success(`Created "${data.job_name}"`);
              setCreateOpen(false);
            } catch (err) {
              toast.error(apiErrorMessage(err));
            }
          }}
          onCancel={() => setCreateOpen(false)}
          loading={createVacancy.isPending}
        />
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete vacancy"
        description={
          <p>
            Permanently delete{' '}
            <span className="text-[var(--color-fg)] font-medium">{deleteTarget?.job_name}</span>?
          </p>
        }
        destructive
        confirmLabel="Delete"
        loading={deleteVacancy.isPending}
        onConfirm={async () => {
          if (!deleteTarget) return;
          try {
            await deleteVacancy.mutateAsync({ id: deleteTarget.id });
            toast.success('Vacancy deleted');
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
