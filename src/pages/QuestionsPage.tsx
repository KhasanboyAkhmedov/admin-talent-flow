import { useMemo, useState } from 'react';
import { toast } from 'sonner';
import { ListChecks, Pencil, Plus, Trash2, Upload } from 'lucide-react';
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
import { ProgressBar } from '../components/ui/ProgressBar';
import { QuestionForm } from '../components/forms/QuestionForm';
import {
  useBulkCreateQuestions,
  useCreateQuestion,
  useDeleteQuestion,
  useQuestionCategories,
  useQuestions,
  useUpdateQuestion,
  type QuestionsListParams,
} from '../hooks/useQuestions';
import { apiErrorMessage } from '../lib/api';
import { clampString } from '../lib/utils';
import type { QuestionOut } from '../types/api';

const PAGE_SIZE = 20;
const DIFFICULTY_STEPS = [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1];

export default function QuestionsPage() {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [diffMin, setDiffMin] = useState('');
  const [diffMax, setDiffMax] = useState('');
  const [offset, setOffset] = useState(0);
  const [createOpen, setCreateOpen] = useState(false);
  const [bulkOpen, setBulkOpen] = useState(false);
  const [editing, setEditing] = useState<QuestionOut | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<QuestionOut | null>(null);

  const params = useMemo<QuestionsListParams>(
    () => ({
      search: search || undefined,
      category: category || undefined,
      difficulty_min: diffMin ? Number(diffMin) : undefined,
      difficulty_max: diffMax ? Number(diffMax) : undefined,
      offset,
      limit: PAGE_SIZE,
    }),
    [search, category, diffMin, diffMax, offset],
  );

  const questions = useQuestions(params);
  const { categories } = useQuestionCategories();
  const filtersActive = Boolean(search || category || diffMin || diffMax);
  const clearFilters = () => {
    setSearch('');
    setCategory('');
    setDiffMin('');
    setDiffMax('');
    setOffset(0);
  };
  const createQuestion = useCreateQuestion();
  const updateQuestion = useUpdateQuestion();
  const deleteQuestion = useDeleteQuestion();
  const bulkCreate = useBulkCreateQuestions();

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="Assessment bank"
        title="Questions"
        description="Multiple-choice items with weighted points and adaptive difficulty."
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
              New question
            </Button>
          </>
        }
      />

      <Card>
        <div className="flex flex-wrap items-end gap-3 mb-4">
          <div className="w-full sm:flex-1 sm:min-w-[240px]">
            <SearchInput
              placeholder="Search questions"
              value={search}
              onDebouncedChange={(v) => {
                setSearch(v);
                setOffset(0);
              }}
            />
          </div>
          <div className="w-full sm:w-[180px]">
            <Select
              aria-label="Filter by category"
              value={category}
              onChange={(e) => {
                setCategory(e.target.value);
                setOffset(0);
              }}
            >
              <option value="">All categories</option>
              {categories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </Select>
          </div>
          <div className="w-full sm:w-[120px]">
            <Select
              aria-label="Minimum difficulty"
              value={diffMin}
              onChange={(e) => {
                setDiffMin(e.target.value);
                setOffset(0);
              }}
            >
              <option value="">Min diff</option>
              {DIFFICULTY_STEPS.map((v) => (
                <option key={v} value={v}>
                  {v.toFixed(1)}
                </option>
              ))}
            </Select>
          </div>
          <div className="w-full sm:w-[120px]">
            <Select
              aria-label="Maximum difficulty"
              value={diffMax}
              onChange={(e) => {
                setDiffMax(e.target.value);
                setOffset(0);
              }}
            >
              <option value="">Max diff</option>
              {DIFFICULTY_STEPS.map((v) => (
                <option key={v} value={v}>
                  {v.toFixed(1)}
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
          data={questions.data?.items ?? []}
          rowKey={(q) => q.id}
          loading={questions.isLoading}
          emptyState="No questions found."
          columns={[
            {
              key: 'text',
              header: 'Question',
              cell: (q) => <span className="text-[var(--color-fg)]">{clampString(q.text, 100)}</span>,
            },
            {
              key: 'category',
              header: 'Category',
              cell: (q) =>
                q.category ? (
                  <Badge tone="accent">{q.category}</Badge>
                ) : (
                  <span className="text-[var(--color-fg-subtle)]">—</span>
                ),
            },
            {
              key: 'difficulty',
              header: 'Difficulty',
              width: '180px',
              cell: (q) => (
                <ProgressBar
                  value={q.difficulty_level * 100}
                  tone={
                    q.difficulty_level < 0.4
                      ? 'success'
                      : q.difficulty_level < 0.7
                        ? 'warning'
                        : 'danger'
                  }
                />
              ),
            },
            {
              key: 'points',
              header: 'Points',
              cell: (q) => <span className="text-[var(--color-fg)]">{q.points}</span>,
            },
            {
              key: 'actions',
              header: '',
              cell: (q) => (
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    className="text-[var(--color-fg-subtle)] hover:text-[var(--color-fg)] p-1.5 rounded-md hover:bg-[var(--color-surface-2)]"
                    onClick={() => setEditing(q)}
                    aria-label="Edit"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    className="text-[var(--color-fg-subtle)] hover:text-[var(--color-danger-fg)] p-1.5 rounded-md hover:bg-[var(--color-danger-soft)]"
                    onClick={() => setDeleteTarget(q)}
                    aria-label="Delete"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ),
            },
          ]}
        />

        {questions.data && (
          <OffsetPagination
            offset={questions.data.offset ?? offset}
            limit={questions.data.limit ?? PAGE_SIZE}
            total={questions.data.total ?? 0}
            onChange={setOffset}
          />
        )}
      </Card>

      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="New question"
        size="lg"
      >
        <QuestionForm
          onSubmit={async (payload) => {
            try {
              await createQuestion.mutateAsync(payload);
              toast.success('Question created');
              setCreateOpen(false);
            } catch (err) {
              toast.error(apiErrorMessage(err));
            }
          }}
          onCancel={() => setCreateOpen(false)}
          loading={createQuestion.isPending}
        />
      </Modal>

      <Modal
        open={Boolean(editing)}
        onClose={() => setEditing(null)}
        title="Edit question"
        size="lg"
      >
        {editing && (
          <QuestionForm
            defaultValues={editing}
            onSubmit={async (payload) => {
              try {
                await updateQuestion.mutateAsync({ id: editing.id, data: payload });
                toast.success('Question updated');
                setEditing(null);
              } catch (err) {
                toast.error(apiErrorMessage(err));
              }
            }}
            onCancel={() => setEditing(null)}
            loading={updateQuestion.isPending}
            submitLabel="Save changes"
          />
        )}
      </Modal>

      <Modal
        open={bulkOpen}
        onClose={() => setBulkOpen(false)}
        title="Bulk import questions"
        description="Paste a JSON array of question payloads."
        size="lg"
      >
        <BulkQuestionForm
          onCancel={() => setBulkOpen(false)}
          loading={bulkCreate.isPending}
          onSubmit={async (data) => {
            try {
              const result = await bulkCreate.mutateAsync(data);
              toast.success(`Created ${result.length} questions`);
              setBulkOpen(false);
            } catch (err) {
              toast.error(apiErrorMessage(err));
            }
          }}
        />
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete question"
        description={<p>This will remove the question from any practices that use it.</p>}
        destructive
        loading={deleteQuestion.isPending}
        confirmLabel="Delete"
        onConfirm={async () => {
          if (!deleteTarget) return;
          try {
            await deleteQuestion.mutateAsync({ id: deleteTarget.id, force: true });
            toast.success('Question deleted');
            setDeleteTarget(null);
          } catch (err) {
            toast.error(apiErrorMessage(err));
          }
        }}
        onCancel={() => setDeleteTarget(null)}
      />

      {!questions.isLoading && (questions.data?.items?.length ?? 0) === 0 && (
        <Card>
          <div className="text-center py-6">
            <ListChecks className="h-6 w-6 text-[var(--color-fg-subtle)] mx-auto mb-2" />
            <p className="text-sm text-[var(--color-fg-muted)]">No questions yet — create your first one.</p>
          </div>
        </Card>
      )}
    </div>
  );
}

function BulkQuestionForm({
  onSubmit,
  onCancel,
  loading,
}: {
  onSubmit: (payload: Parameters<ReturnType<typeof useBulkCreateQuestions>['mutateAsync']>[0]) => Promise<void>;
  onCancel: () => void;
  loading: boolean;
}) {
  const [raw, setRaw] = useState(
    '[\n  {\n    "text": "What is 2+2?",\n    "options": [{"text":"3"},{"text":"4"},{"text":"5"}],\n    "correct_option_index": 1,\n    "category": "Math",\n    "points": 1,\n    "difficulty_level": 0.2\n  }\n]',
  );
  const [error, setError] = useState<string | null>(null);

  const submit = async () => {
    setError(null);
    try {
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) throw new Error('Expected a JSON array');
      await onSubmit(parsed);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invalid JSON');
    }
  };

  return (
    <div className="flex flex-col gap-4">
      <textarea
        value={raw}
        onChange={(e) => setRaw(e.target.value)}
        rows={14}
        className="w-full bg-[var(--color-surface-1)] border border-[var(--color-border-strong)] rounded-lg p-3 text-xs font-mono text-[var(--color-fg-soft)] focus:outline-none focus:border-[#6366f1]"
      />
      {error && (
        <p className="text-xs text-[var(--color-danger-fg)] bg-[var(--color-danger-soft)] border border-[rgba(244,63,94,0.25)] rounded-lg p-2">
          {error}
        </p>
      )}
      <div className="flex justify-end gap-2">
        <Button variant="secondary" onClick={onCancel} disabled={loading}>
          Cancel
        </Button>
        <Button onClick={submit} loading={loading}>
          Import
        </Button>
      </div>
    </div>
  );
}
