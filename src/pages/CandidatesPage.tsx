import { useMemo, useState } from 'react';
import { toast } from 'sonner';
import { Check, FileText, GraduationCap, Trash2, X } from 'lucide-react';
import { PageHeader } from '../components/ui/PageHeader';
import { Card } from '../components/ui/Card';
import { Table } from '../components/ui/Table';
import { ProgressBar } from '../components/ui/ProgressBar';
import { Badge, StatusBadge } from '../components/ui/Badge';
import { SearchInput } from '../components/ui/SearchInput';
import { Select } from '../components/ui/Select';
import { SlideOver } from '../components/ui/SlideOver';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { OffsetPagination } from '../components/ui/Pagination';
import {
  useCandidates,
  useDeleteCandidate,
  useUpdateCandidateStatus,
  type CandidatesListParams,
} from '../hooks/useCandidates';
import { useCompanies } from '../hooks/useCompanies';
import { useVacancies } from '../hooks/useVacancies';
import { apiErrorMessage } from '../lib/api';
import { formatRelative } from '../lib/utils';
import {
  APPLIED_STATUS,
  CANDIDATE_STATUSES,
  REJECTED_STATUS,
  normalizeCandidateStatus,
} from '../lib/candidateStatus';
import { ConfirmApplicantModal } from '../components/candidates/ConfirmApplicantModal';
import { Button } from '../components/ui/Button';
import type { AdminCandidateOut } from '../types/api';

const PAGE_SIZE = 20;
const STATUSES = CANDIDATE_STATUSES;

export default function CandidatesPage() {
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [vacancyId, setVacancyId] = useState('');
  const [companyId, setCompanyId] = useState('');
  const [offset, setOffset] = useState(0);
  const [selected, setSelected] = useState<AdminCandidateOut | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<AdminCandidateOut | null>(null);
  const [confirmTarget, setConfirmTarget] = useState<AdminCandidateOut | null>(null);

  const params = useMemo<CandidatesListParams>(
    () => ({
      search: search || undefined,
      status: status || undefined,
      vacancy_id: vacancyId || undefined,
      company_id: companyId || undefined,
      offset,
      limit: PAGE_SIZE,
    }),
    [search, status, vacancyId, companyId, offset],
  );

  const candidates = useCandidates(params);
  const vacancies = useVacancies({ limit: 100 });
  const companies = useCompanies({ limit: 100 });
  const updateStatus = useUpdateCandidateStatus();
  const deleteCandidate = useDeleteCandidate();

  const filtersActive = Boolean(search || status || vacancyId || companyId);
  const clearFilters = () => {
    setSearch('');
    setStatus('');
    setVacancyId('');
    setCompanyId('');
    setOffset(0);
  };

  const handleReject = (candidate: AdminCandidateOut) =>
    updateStatus.mutate(
      { id: candidate.id, status: REJECTED_STATUS },
      {
        onSuccess: () => toast.success(`${candidate.full_name} rejected`),
        onError: (err) => toast.error(apiErrorMessage(err)),
      },
    );

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="Pipeline"
        title="Candidates"
        description="Move applicants through the hiring funnel and inspect AI scores."
      />

      <Card>
        <div className="flex flex-wrap items-end gap-3 mb-4">
          <div className="w-full sm:flex-1 sm:min-w-[240px]">
            <SearchInput
              placeholder="Search by name"
              value={search}
              onDebouncedChange={(v) => {
                setSearch(v);
                setOffset(0);
              }}
            />
          </div>
          <div className="w-full sm:w-[160px]">
            <Select
              value={status}
              onChange={(e) => {
                setStatus(e.target.value);
                setOffset(0);
              }}
            >
              <option value="">All statuses</option>
              {STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </Select>
          </div>
          <div className="w-full sm:w-[200px]">
            <Select
              value={vacancyId}
              onChange={(e) => {
                setVacancyId(e.target.value);
                setOffset(0);
              }}
            >
              <option value="">All vacancies</option>
              {(vacancies.data?.items ?? []).map((v) => (
                <option key={v.id} value={v.id}>
                  {v.job_name}
                </option>
              ))}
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
          {filtersActive && (
            <Button variant="ghost" onClick={clearFilters}>
              Clear
            </Button>
          )}
        </div>

        <Table
          data={candidates.data?.items ?? []}
          rowKey={(c) => c.id}
          loading={candidates.isLoading}
          onRowClick={(c) => setSelected(c)}
          emptyState="No candidates match these filters."
          columns={[
            {
              key: 'name',
              header: 'Candidate',
              cell: (c) => (
                <div>
                  <div className="text-[var(--color-fg)]">{c.full_name}</div>
                  {c.user?.email && (
                    <div className="text-xs text-[var(--color-fg-subtle)]">{c.user.email}</div>
                  )}
                </div>
              ),
            },
            {
              key: 'vacancy',
              header: 'Vacancy',
              cell: (c) => (
                <span className="text-[var(--color-fg-soft)]">{c.vacancy?.job_name || '—'}</span>
              ),
            },
            {
              key: 'company',
              header: 'Company',
              cell: (c) => (
                <span className="text-[var(--color-fg-soft)]">{c.company?.name || '—'}</span>
              ),
            },
            {
              key: 'ai',
              header: 'AI score',
              width: '180px',
              cell: (c) => <ProgressBar value={c.ai_score ?? 0} max={100} />,
            },
            {
              key: 'status',
              header: 'Status',
              cell: (c) => (
                <select
                  value={normalizeCandidateStatus(c.status)}
                  onClick={(e) => e.stopPropagation()}
                  onChange={(e) =>
                    updateStatus.mutate(
                      { id: c.id, status: e.target.value },
                      {
                        onSuccess: () => toast.success('Status updated'),
                        onError: (err) => toast.error(apiErrorMessage(err)),
                      },
                    )
                  }
                  className="bg-[var(--color-surface-1)] border border-[var(--color-border-strong)] rounded-md px-2 py-1 text-xs text-[var(--color-fg)]"
                >
                  {STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              ),
            },
            {
              key: 'applied',
              header: 'Applied',
              cell: (c) => <span className="text-xs text-[var(--color-fg-muted)]">{formatRelative(c.created_at)}</span>,
            },
            {
              key: 'actions',
              header: '',
              headerClassName: 'w-44',
              cell: (c) => (
                <div className="flex items-center justify-end gap-1.5">
                  {normalizeCandidateStatus(c.status) === APPLIED_STATUS && (
                    <>
                      <Button
                        size="sm"
                        variant="secondary"
                        leftIcon={<Check className="h-3.5 w-3.5" />}
                        onClick={(e) => {
                          e.stopPropagation();
                          setConfirmTarget(c);
                        }}
                      >
                        Confirm
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        leftIcon={<X className="h-3.5 w-3.5" />}
                        onClick={(e) => {
                          e.stopPropagation();
                          handleReject(c);
                        }}
                      >
                        Reject
                      </Button>
                    </>
                  )}
                  <button
                    type="button"
                    className="text-[var(--color-fg-subtle)] hover:text-[var(--color-danger-fg)] p-1.5 rounded-md hover:bg-[var(--color-danger-soft)]"
                    onClick={(e) => {
                      e.stopPropagation();
                      setDeleteTarget(c);
                    }}
                    aria-label="Delete"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ),
            },
          ]}
        />

        {candidates.data && (
          <OffsetPagination
            offset={candidates.data.offset ?? offset}
            limit={candidates.data.limit ?? PAGE_SIZE}
            total={candidates.data.total ?? 0}
            onChange={setOffset}
          />
        )}
      </Card>

      <SlideOver
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected?.full_name}
        description={selected?.vacancy?.job_name}
        width="md"
      >
        {selected && (
          <div className="flex flex-col gap-5">
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge status={normalizeCandidateStatus(selected.status)} />
              {selected.user?.email && <Badge tone="muted">{selected.user.email}</Badge>}
            </div>

            {normalizeCandidateStatus(selected.status) === APPLIED_STATUS && (
              <div className="flex gap-2">
                <Button
                  size="sm"
                  variant="secondary"
                  leftIcon={<Check className="h-3.5 w-3.5" />}
                  onClick={() => setConfirmTarget(selected)}
                >
                  Confirm
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  leftIcon={<X className="h-3.5 w-3.5" />}
                  onClick={() => {
                    handleReject(selected);
                    setSelected(null);
                  }}
                >
                  Reject
                </Button>
              </div>
            )}

            <div>
              <p className="text-[11px] uppercase tracking-wider text-[var(--color-fg-subtle)] mb-1">AI score</p>
              <ProgressBar value={selected.ai_score ?? 0} max={100} />
            </div>

            {selected.resume_loc && (
              <a
                href={selected.resume_loc}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 text-[var(--color-accent-fg)] text-sm hover:underline"
              >
                <FileText className="h-4 w-4" /> View resume
              </a>
            )}

            <Section title="Education" icon={GraduationCap} content={selected.education} />
            <Section title="Experience" content={selected.experience} />
            <Section title="Skills" content={selected.skills} />
          </div>
        )}
      </SlideOver>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete candidate"
        description={
          <p>
            Permanently delete{' '}
            <span className="text-[var(--color-fg)] font-medium">{deleteTarget?.full_name}</span>?
          </p>
        }
        destructive
        confirmLabel="Delete"
        loading={deleteCandidate.isPending}
        onConfirm={async () => {
          if (!deleteTarget) return;
          try {
            await deleteCandidate.mutateAsync(deleteTarget.id);
            toast.success('Candidate deleted');
            setDeleteTarget(null);
          } catch (err) {
            toast.error(apiErrorMessage(err));
          }
        }}
        onCancel={() => setDeleteTarget(null)}
      />

      <ConfirmApplicantModal
        open={Boolean(confirmTarget)}
        candidate={confirmTarget}
        vacancyId={confirmTarget?.vacancy_id}
        onClose={() => setConfirmTarget(null)}
        onConfirmed={() => setSelected(null)}
      />
    </div>
  );
}

function Section({
  title,
  content,
  icon: Icon,
}: {
  title: string;
  content?: string;
  icon?: typeof GraduationCap;
}) {
  if (!content) return null;
  return (
    <div>
      <h4 className="text-[11px] uppercase tracking-wider text-[var(--color-fg-subtle)] mb-1 flex items-center gap-1.5">
        {Icon && <Icon className="h-3.5 w-3.5" />} {title}
      </h4>
      <p className="text-sm text-[var(--color-fg-soft)] whitespace-pre-wrap">{content}</p>
    </div>
  );
}
