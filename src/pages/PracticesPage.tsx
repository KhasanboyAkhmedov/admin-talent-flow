import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { Plus, Trash2 } from 'lucide-react';
import { PageHeader } from '../components/ui/PageHeader';
import { Card } from '../components/ui/Card';
import { Table } from '../components/ui/Table';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { SearchInput } from '../components/ui/SearchInput';
import { Select } from '../components/ui/Select';
import { Modal } from '../components/ui/Modal';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { OffsetPagination } from '../components/ui/Pagination';
import { PracticeForm } from '../components/forms/PracticeForm';
import {
  useCreatePractice,
  useDeletePractice,
  usePractices,
  useUpdatePractice,
  type PracticesListParams,
} from '../hooks/usePractices';
import { apiErrorMessage } from '../lib/api';
import { formatDateTime } from '../lib/utils';
import type { PracticeOut } from '../types/api';

const PAGE_SIZE = 20;

export default function PracticesPage() {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [validity, setValidity] = useState<'all' | 'true' | 'false'>('all');
  const [offset, setOffset] = useState(0);
  const [createOpen, setCreateOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<PracticeOut | null>(null);

  const params = useMemo<PracticesListParams>(
    () => ({
      search: search || undefined,
      is_valid: validity === 'all' ? undefined : validity === 'true',
      offset,
      limit: PAGE_SIZE,
    }),
    [search, validity, offset],
  );

  const practices = usePractices(params);
  const createPractice = useCreatePractice();
  const updatePractice = useUpdatePractice();
  const deletePractice = useDeletePractice();

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="Assessments"
        title="Practices"
        description="Bundle questions into timed assessments, assign users, and send invitations."
        actions={
          <Button leftIcon={<Plus className="h-4 w-4" />} onClick={() => setCreateOpen(true)}>
            New practice
          </Button>
        }
      />

      <Card>
        <div className="flex flex-wrap items-end gap-3 mb-4">
          <div className="flex-1 min-w-[240px]">
            <SearchInput
              placeholder="Search practices"
              value={search}
              onDebouncedChange={(v) => {
                setSearch(v);
                setOffset(0);
              }}
            />
          </div>
          <div className="w-[160px]">
            <Select
              value={validity}
              onChange={(e) => {
                setValidity(e.target.value as typeof validity);
                setOffset(0);
              }}
            >
              <option value="all">All</option>
              <option value="true">Valid</option>
              <option value="false">Invalid</option>
            </Select>
          </div>
        </div>

        <Table
          data={practices.data?.items ?? []}
          rowKey={(p) => p.practice_id}
          loading={practices.isLoading}
          onRowClick={(p) => navigate(`/admin/practices/${p.practice_id}`)}
          emptyState="No practices found."
          columns={[
            {
              key: 'title',
              header: 'Title',
              cell: (p) => (
                <div>
                  <div className="text-[var(--color-fg)]">{p.title}</div>
                  {p.description && (
                    <div className="text-xs text-[var(--color-fg-subtle)] mt-0.5 truncate max-w-md">
                      {p.description}
                    </div>
                  )}
                </div>
              ),
            },
            {
              key: 'tags',
              header: 'Tags',
              cell: (p) => (
                <div className="flex flex-wrap gap-1">
                  {p.tags.slice(0, 3).map((t) => (
                    <Badge key={t} tone="muted">
                      {t}
                    </Badge>
                  ))}
                  {p.tags.length > 3 && (
                    <span className="text-[11px] text-[var(--color-fg-subtle)]">+{p.tags.length - 3}</span>
                  )}
                </div>
              ),
            },
            {
              key: 'questions',
              header: 'Questions',
              cell: (p) => (
                <span className="text-[var(--color-fg)]">{p.question_count ?? p.question_ids.length}</span>
              ),
            },
            {
              key: 'assigned',
              header: 'Assigned',
              cell: (p) => <span className="text-[var(--color-fg)]">{p.assignment_count ?? 0}</span>,
            },
            {
              key: 'completed',
              header: 'Completed',
              cell: (p) => <span className="text-[var(--color-fg)]">{p.completed_count ?? 0}</span>,
            },
            {
              key: 'deadline',
              header: 'Deadline',
              cell: (p) => (
                <span className="text-xs text-[var(--color-fg-muted)]">{formatDateTime(p.deadline)}</span>
              ),
            },
            {
              key: 'valid',
              header: 'Valid',
              cell: (p) => (
                <ValidToggle
                  practiceId={p.practice_id}
                  isValid={p.is_valid}
                  onToggle={async (next) => {
                    try {
                      await updatePractice.mutateAsync({
                        id: p.practice_id,
                        data: { is_valid: next },
                      });
                    } catch (err) {
                      toast.error(apiErrorMessage(err));
                    }
                  }}
                />
              ),
            },
            {
              key: 'actions',
              header: '',
              headerClassName: 'w-12',
              cell: (p) => (
                <button
                  type="button"
                  className="text-[var(--color-fg-subtle)] hover:text-[var(--color-danger-fg)] p-1.5 rounded-md hover:bg-[var(--color-danger-soft)]"
                  onClick={(e) => {
                    e.stopPropagation();
                    setDeleteTarget(p);
                  }}
                  aria-label="Delete"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              ),
            },
          ]}
        />

        {practices.data && (
          <OffsetPagination
            offset={practices.data.offset ?? offset}
            limit={practices.data.limit ?? PAGE_SIZE}
            total={practices.data.total ?? 0}
            onChange={setOffset}
          />
        )}
      </Card>

      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Create practice"
        size="lg"
      >
        <PracticeForm
          onSubmit={async (data) => {
            try {
              const created = await createPractice.mutateAsync(data);
              toast.success(`Created "${created.title}"`);
              setCreateOpen(false);
            } catch (err) {
              toast.error(apiErrorMessage(err));
            }
          }}
          onCancel={() => setCreateOpen(false)}
          loading={createPractice.isPending}
        />
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete practice"
        description={
          <p>
            Permanently delete{' '}
            <span className="text-[var(--color-fg)] font-medium">{deleteTarget?.title}</span>?
          </p>
        }
        destructive
        confirmLabel="Delete"
        loading={deletePractice.isPending}
        onConfirm={async () => {
          if (!deleteTarget) return;
          try {
            await deletePractice.mutateAsync({ id: deleteTarget.practice_id });
            toast.success('Practice deleted');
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

function ValidToggle({
  isValid,
  onToggle,
}: {
  practiceId: string;
  isValid: boolean;
  onToggle: (next: boolean) => Promise<void>;
}) {
  const [pending, setPending] = useState(false);
  return (
    <button
      type="button"
      onClick={async (e) => {
        e.stopPropagation();
        setPending(true);
        try {
          await onToggle(!isValid);
        } finally {
          setPending(false);
        }
      }}
      disabled={pending}
      className={`relative inline-flex h-5 w-9 rounded-full transition-colors ${
        isValid ? 'bg-[#10b981]' : 'bg-[var(--color-surface-3)]'
      }`}
      aria-label="Toggle valid"
    >
      <span
        className={`inline-block h-3.5 w-3.5 rounded-full bg-white transition-transform mt-[3px] ${
          isValid ? 'translate-x-[18px]' : 'translate-x-[3px]'
        }`}
      />
    </button>
  );
}
