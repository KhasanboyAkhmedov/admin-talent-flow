import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Calendar, Check, Pencil, Trash2, X } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '../components/ui/Button';
import { Card, CardHeader } from '../components/ui/Card';
import { Modal } from '../components/ui/Modal';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { Skeleton } from '../components/ui/Skeleton';
import { Table } from '../components/ui/Table';
import { StatusBadge, Badge } from '../components/ui/Badge';
import { ProgressBar } from '../components/ui/ProgressBar';
import { VacancyForm } from '../components/forms/VacancyForm';
import {
  useDeleteVacancy,
  useUpdateVacancy,
  useVacancy,
  useVacancyCandidates,
} from '../hooks/useVacancies';
import { useUpdateCandidateStatus } from '../hooks/useCandidates';
import { apiErrorMessage } from '../lib/api';
import { formatDate, formatRelative } from '../lib/utils';
import {
  APPLIED_STATUS,
  CANDIDATE_STATUSES,
  REJECTED_STATUS,
  normalizeCandidateStatus,
} from '../lib/candidateStatus';
import { ConfirmApplicantModal } from '../components/candidates/ConfirmApplicantModal';
import type { AdminCandidateOut } from '../types/api';

export default function VacancyDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const vacancy = useVacancy(id);
  const candidates = useVacancyCandidates(id, { limit: 50 });
  const updateVacancy = useUpdateVacancy();
  const deleteVacancy = useDeleteVacancy();
  const updateStatus = useUpdateCandidateStatus();

  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [confirmTarget, setConfirmTarget] = useState<AdminCandidateOut | null>(null);

  const handleReject = (candidate: AdminCandidateOut) =>
    updateStatus.mutate(
      { id: candidate.id, status: REJECTED_STATUS },
      {
        onSuccess: () => toast.success(`${candidate.full_name} rejected`),
        onError: (err) => toast.error(apiErrorMessage(err)),
      },
    );

  const breakdown = vacancy.data?.candidate_status_breakdown ?? {};
  const totalCandidates = Object.values(breakdown).reduce((a, b) => a + b, 0) || 1;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => navigate(-1)}
          leftIcon={<ArrowLeft className="h-4 w-4" />}
        >
          Back
        </Button>
        <div className="flex items-center gap-2">
          <Button
            variant="secondary"
            leftIcon={<Pencil className="h-4 w-4" />}
            onClick={() => setEditOpen(true)}
          >
            Edit
          </Button>
          <Button
            variant="danger"
            leftIcon={<Trash2 className="h-4 w-4" />}
            onClick={() => setDeleteOpen(true)}
          >
            Delete
          </Button>
        </div>
      </div>

      <Card>
        {vacancy.isLoading ? (
          <Skeleton className="h-20" />
        ) : !vacancy.data ? (
          <p className="text-[var(--color-fg-muted)]">Vacancy not found.</p>
        ) : (
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 mb-2">
                {vacancy.data.status && <StatusBadge status={vacancy.data.status} />}
                <Badge tone="accent">{vacancy.data.tag}</Badge>
                {vacancy.data.company?.name && (
                  <Badge tone="muted">{vacancy.data.company.name}</Badge>
                )}
              </div>
              <h2 className="font-display text-2xl text-[var(--color-fg)]">{vacancy.data.job_name}</h2>
              <p className="text-sm text-[var(--color-fg-muted)] mt-3 max-w-2xl whitespace-pre-wrap">
                {vacancy.data.job_description}
              </p>
              <div className="mt-4 text-xs text-[var(--color-fg-muted)] flex items-center gap-1.5">
                <Calendar className="h-3.5 w-3.5" />
                {formatDate(vacancy.data.start_date)} → {formatDate(vacancy.data.end_date)}
              </div>
            </div>
          </div>
        )}
      </Card>

      {Object.keys(breakdown).length > 0 && (
        <Card>
          <CardHeader title="Pipeline breakdown" />
          <div className="space-y-2">
            {Object.entries(breakdown).map(([status, count]) => (
              <div key={status} className="flex items-center gap-3">
                <span className="w-32 text-sm text-[var(--color-fg-soft)]">{status}</span>
                <div className="flex-1">
                  <ProgressBar value={count} max={totalCandidates} tone="accent" showLabel={false} />
                </div>
                <span className="text-xs text-[var(--color-fg-muted)] tabular-nums w-12 text-right">{count}</span>
              </div>
            ))}
          </div>
        </Card>
      )}

      <Card>
        <CardHeader
          title="Candidates"
          description="Update statuses inline to move candidates through the pipeline"
        />
        <Table
          data={candidates.data?.items ?? []}
          rowKey={(c) => c.id}
          loading={candidates.isLoading}
          emptyState="No candidates yet."
          columns={[
            {
              key: 'name',
              header: 'Name',
              cell: (c) => <span className="text-[var(--color-fg)]">{c.full_name}</span>,
            },
            {
              key: 'ai_score',
              header: 'AI score',
              width: '200px',
              cell: (c) => <ProgressBar value={c.ai_score ?? 0} max={100} />,
            },
            {
              key: 'created',
              header: 'Applied',
              cell: (c) => <span className="text-xs text-[var(--color-fg-muted)]">{formatRelative(c.created_at)}</span>,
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
                  {CANDIDATE_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              ),
            },
            {
              key: 'review',
              header: '',
              headerClassName: 'w-44',
              cell: (c) =>
                normalizeCandidateStatus(c.status) === APPLIED_STATUS ? (
                  <div className="flex items-center justify-end gap-1.5">
                    <Button
                      size="sm"
                      variant="secondary"
                      leftIcon={<Check className="h-3.5 w-3.5" />}
                      onClick={() => setConfirmTarget(c)}
                    >
                      Confirm
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      leftIcon={<X className="h-3.5 w-3.5" />}
                      onClick={() => handleReject(c)}
                    >
                      Reject
                    </Button>
                  </div>
                ) : null,
            },
          ]}
        />
      </Card>

      <Modal
        open={editOpen}
        onClose={() => setEditOpen(false)}
        title="Edit vacancy"
        size="lg"
      >
        {vacancy.data && (
          <VacancyForm
            defaultValues={{
              job_name: vacancy.data.job_name,
              job_description: vacancy.data.job_description,
              tag: vacancy.data.tag,
              start_date: vacancy.data.start_date,
              end_date: vacancy.data.end_date,
              company_id: vacancy.data.company_id,
              practice_id: vacancy.data.practice_id ?? undefined,
              is_available: vacancy.data.is_available,
            }}
            onSubmit={async (data) => {
              try {
                await updateVacancy.mutateAsync({ id: vacancy.data!.id, data });
                toast.success('Vacancy updated');
                setEditOpen(false);
              } catch (err) {
                toast.error(apiErrorMessage(err));
              }
            }}
            onCancel={() => setEditOpen(false)}
            loading={updateVacancy.isPending}
            submitLabel="Save changes"
          />
        )}
      </Modal>

      <ConfirmDialog
        open={deleteOpen}
        title="Delete vacancy"
        description={<p>Permanently delete this vacancy?</p>}
        destructive
        confirmLabel="Delete"
        loading={deleteVacancy.isPending}
        onConfirm={async () => {
          if (!id) return;
          try {
            await deleteVacancy.mutateAsync({ id });
            toast.success('Vacancy deleted');
            navigate('/admin/vacancies');
          } catch (err) {
            toast.error(apiErrorMessage(err));
          }
        }}
        onCancel={() => setDeleteOpen(false)}
      />

      <ConfirmApplicantModal
        open={Boolean(confirmTarget)}
        candidate={confirmTarget}
        vacancyId={id}
        onClose={() => setConfirmTarget(null)}
      />
    </div>
  );
}
