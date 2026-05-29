import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ChevronRight, ListChecks } from 'lucide-react';
import { Input, Textarea } from '../ui/Input';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { Select } from '../ui/Select';
import { SearchInput } from '../ui/SearchInput';
import { Skeleton } from '../ui/Skeleton';
import { useQuestionCategories, useQuestions } from '../../hooks/useQuestions';
import { clampString } from '../../lib/utils';
import type { PracticeCreate } from '../../types/api';

const DIFFICULTY_STEPS = [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1];

const schema = z.object({
  title: z.string().trim().min(1, 'Title is required'),
  description: z.string().trim().optional(),
  duration_minutes: z
    .string()
    .min(1, 'Required')
    .refine((v) => Number.isFinite(Number(v)) && Number(v) > 0, 'Must be > 0'),
  deadline: z.string().min(1, 'Deadline is required'),
  tags: z.string().optional(),
});

type Step1Form = z.infer<typeof schema>;

interface PracticeFormProps {
  defaultValues?: Partial<PracticeCreate>;
  onSubmit: (payload: PracticeCreate) => Promise<unknown> | void;
  onCancel: () => void;
  loading?: boolean;
  submitLabel?: string;
}

export function PracticeForm({
  defaultValues,
  onSubmit,
  onCancel,
  loading,
  submitLabel = 'Create practice',
}: PracticeFormProps) {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [step1, setStep1] = useState<Step1Form | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(
    new Set(defaultValues?.question_ids ?? []),
  );
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [diffMin, setDiffMin] = useState('');
  const [diffMax, setDiffMax] = useState('');
  const { categories } = useQuestionCategories();
  const questions = useQuestions({
    search: search || undefined,
    category: category || undefined,
    difficulty_min: diffMin ? Number(diffMin) : undefined,
    difficulty_max: diffMax ? Number(diffMax) : undefined,
    limit: 50,
  });
  const filtersActive = Boolean(search || category || diffMin || diffMax);
  const clearFilters = () => {
    setSearch('');
    setCategory('');
    setDiffMin('');
    setDiffMax('');
  };

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<Step1Form>({
    resolver: zodResolver(schema),
    defaultValues: {
      title: defaultValues?.title ?? '',
      description: defaultValues?.description ?? '',
      duration_minutes: String(defaultValues?.duration_minutes ?? 30),
      deadline: defaultValues?.deadline ?? '',
      tags: defaultValues?.tags?.join(', ') ?? '',
    },
  });

  const goNext = handleSubmit((values) => {
    setStep1(values);
    setStep(2);
  });

  const finish = async () => {
    if (!step1) return;
    const tags = step1.tags
      ? step1.tags.split(',').map((t) => t.trim()).filter(Boolean)
      : [];
    await onSubmit({
      title: step1.title,
      description: step1.description || undefined,
      duration_minutes: Number(step1.duration_minutes),
      deadline: step1.deadline,
      question_ids: Array.from(selectedIds),
      tags,
      is_valid: defaultValues?.is_valid ?? true,
    });
  };

  const toggle = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-center gap-2">
        {([1, 2, 3] as const).map((s) => (
          <div key={s} className="flex items-center gap-2">
            <div
              className={`h-7 w-7 rounded-full grid place-items-center text-xs font-medium border ${
                s <= step
                  ? 'bg-[var(--color-accent-soft)] border-[#6366f1] text-[var(--color-fg)]'
                  : 'border-[var(--color-border-strong)] text-[var(--color-fg-subtle)]'
              }`}
            >
              {s}
            </div>
            <span
              className={`text-sm ${s === step ? 'text-[var(--color-fg)]' : 'text-[var(--color-fg-subtle)]'}`}
            >
              {s === 1 ? 'Details' : s === 2 ? 'Questions' : 'Review'}
            </span>
            {s < 3 && <ChevronRight className="h-3.5 w-3.5 text-[var(--color-fg-subtle)]" />}
          </div>
        ))}
      </div>

      {step === 1 && (
        <form onSubmit={goNext} className="flex flex-col gap-4">
          <Input label="Title *" error={errors.title?.message} {...register('title')} />
          <Textarea
            label="Description"
            rows={3}
            error={errors.description?.message}
            {...register('description')}
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Duration (minutes) *"
              type="number"
              min={1}
              error={errors.duration_minutes?.message}
              {...register('duration_minutes')}
            />
            <Input
              label="Deadline *"
              type="datetime-local"
              error={errors.deadline?.message}
              {...register('deadline')}
            />
          </div>
          <Input label="Tags (comma separated)" {...register('tags')} />
          <div className="flex justify-end gap-2 mt-2">
            <Button variant="secondary" type="button" onClick={onCancel}>
              Cancel
            </Button>
            <Button type="submit">Next</Button>
          </div>
        </form>
      )}

      {step === 2 && (
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <div className="flex-1 min-w-0">
              <SearchInput
                placeholder="Search questions"
                value={search}
                onDebouncedChange={setSearch}
              />
            </div>
            <div className="sm:w-44">
              <Select
                aria-label="Filter by category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              >
                <option value="">All categories</option>
                {categories.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </Select>
            </div>
            <div className="flex gap-3">
              <div className="flex-1 sm:w-28">
                <Select
                  aria-label="Minimum difficulty"
                  value={diffMin}
                  onChange={(e) => setDiffMin(e.target.value)}
                >
                  <option value="">Min diff</option>
                  {DIFFICULTY_STEPS.map((v) => (
                    <option key={v} value={v}>
                      {v.toFixed(1)}
                    </option>
                  ))}
                </Select>
              </div>
              <div className="flex-1 sm:w-28">
                <Select
                  aria-label="Maximum difficulty"
                  value={diffMax}
                  onChange={(e) => setDiffMax(e.target.value)}
                >
                  <option value="">Max diff</option>
                  {DIFFICULTY_STEPS.map((v) => (
                    <option key={v} value={v}>
                      {v.toFixed(1)}
                    </option>
                  ))}
                </Select>
              </div>
            </div>
          </div>
          {filtersActive && (
            <button
              type="button"
              onClick={clearFilters}
              className="self-start text-xs text-[var(--color-fg-muted)] hover:text-[var(--color-fg)] underline"
            >
              Clear filters
            </button>
          )}
          <div className="max-h-[400px] overflow-y-auto rounded-lg border border-[var(--color-border)]">
            {questions.isLoading ? (
              <div className="p-3 space-y-2">
                {Array.from({ length: 4 }).map((_, i) => (
                  <Skeleton key={i} className="h-8" />
                ))}
              </div>
            ) : (questions.data?.items?.length ?? 0) === 0 ? (
              <div className="p-6 text-center text-sm text-[var(--color-fg-muted)]">
                <ListChecks className="h-5 w-5 mx-auto mb-1" /> No questions found
              </div>
            ) : (
              <ul className="divide-y divide-[var(--color-border)]">
                {(questions.data?.items ?? []).map((q) => {
                  const checked = selectedIds.has(q.id);
                  return (
                    <li key={q.id}>
                      <label className="flex items-start gap-3 p-3 cursor-pointer hover:bg-[var(--color-surface-2)]">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggle(q.id)}
                          className="h-4 w-4 mt-0.5 accent-[#6366f1]"
                        />
                        <div className="flex-1 min-w-0">
                          <div className="text-sm text-[var(--color-fg)]">{clampString(q.text, 110)}</div>
                          <div className="text-[11px] text-[var(--color-fg-subtle)] mt-1 flex gap-2">
                            {q.category && <Badge tone="muted">{q.category}</Badge>}
                            <span>Difficulty {q.difficulty_level.toFixed(2)}</span>
                            <span>{q.points} pts</span>
                          </div>
                        </div>
                      </label>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
          <div className="text-xs text-[var(--color-fg-muted)]">
            Selected: <span className="text-[var(--color-fg)]">{selectedIds.size}</span> question(s)
          </div>
          <div className="flex justify-between gap-2 mt-2">
            <Button variant="secondary" type="button" onClick={() => setStep(1)}>
              Back
            </Button>
            <Button
              type="button"
              onClick={() => setStep(3)}
              disabled={selectedIds.size === 0}
            >
              Next
            </Button>
          </div>
        </div>
      )}

      {step === 3 && step1 && (
        <div className="flex flex-col gap-4">
          <div className="glass rounded-xl p-4">
            <h3 className="font-display text-base text-[var(--color-fg)] mb-3">{step1.title}</h3>
            {step1.description && (
              <p className="text-sm text-[var(--color-fg-muted)] mb-3">{step1.description}</p>
            )}
            <dl className="grid grid-cols-2 gap-3 text-sm">
              <div>
                <dt className="text-[11px] uppercase tracking-wider text-[var(--color-fg-subtle)]">Duration</dt>
                <dd className="text-[var(--color-fg)]">{step1.duration_minutes} min</dd>
              </div>
              <div>
                <dt className="text-[11px] uppercase tracking-wider text-[var(--color-fg-subtle)]">Deadline</dt>
                <dd className="text-[var(--color-fg)]">{step1.deadline}</dd>
              </div>
              <div className="col-span-2">
                <dt className="text-[11px] uppercase tracking-wider text-[var(--color-fg-subtle)]">Questions</dt>
                <dd className="text-[var(--color-fg)]">{selectedIds.size} selected</dd>
              </div>
            </dl>
          </div>
          <div className="flex justify-between gap-2">
            <Button variant="secondary" type="button" onClick={() => setStep(2)}>
              Back
            </Button>
            <Button onClick={finish} loading={loading}>
              {submitLabel}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
