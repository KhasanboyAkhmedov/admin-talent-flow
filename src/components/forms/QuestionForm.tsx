import { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { Input, Textarea } from '../ui/Input';
import { Button } from '../ui/Button';
import { Select } from '../ui/Select';
import type { QuestionCreate, QuestionOut } from '../../types/api';

interface Option {
  id: string;
  text: string;
}

const uuid = () =>
  (typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `opt-${Math.random().toString(36).slice(2, 11)}`);

interface QuestionFormProps {
  defaultValues?: Partial<QuestionOut>;
  onSubmit: (payload: QuestionCreate) => Promise<unknown> | void;
  onCancel: () => void;
  loading?: boolean;
  submitLabel?: string;
}

export function QuestionForm({
  defaultValues,
  onSubmit,
  onCancel,
  loading,
  submitLabel = 'Save question',
}: QuestionFormProps) {
  const initialOptions: Option[] =
    defaultValues?.options?.map((o) => ({ id: o.id, text: o.text })) ?? [
      { id: uuid(), text: '' },
      { id: uuid(), text: '' },
    ];

  const [text, setText] = useState(defaultValues?.text ?? '');
  const [options, setOptions] = useState<Option[]>(initialOptions);
  const [correctId, setCorrectId] = useState<string>(
    defaultValues?.correct_answer ?? initialOptions[0]?.id ?? '',
  );
  const [difficulty, setDifficulty] = useState<number>(defaultValues?.difficulty_level ?? 0.5);
  const [category, setCategory] = useState(defaultValues?.category ?? '');
  const [points, setPoints] = useState<number>(defaultValues?.points ?? 1);
  const [error, setError] = useState<string | null>(null);

  const addOption = () => setOptions((prev) => [...prev, { id: uuid(), text: '' }]);
  const removeOption = (id: string) =>
    setOptions((prev) => {
      const next = prev.filter((o) => o.id !== id);
      if (correctId === id) setCorrectId(next[0]?.id ?? '');
      return next;
    });

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!text.trim()) return setError('Question text is required.');
    const trimmed = options.map((o) => ({ id: o.id, text: o.text.trim() }));
    if (trimmed.some((o) => !o.text)) return setError('Each option must have text.');
    if (trimmed.length < 2) return setError('Provide at least two options.');
    if (!trimmed.find((o) => o.id === correctId)) return setError('Select a correct answer.');

    await onSubmit({
      text: text.trim(),
      options: trimmed,
      correct_answer: correctId,
      difficulty_level: difficulty,
      category: category.trim() || undefined,
      points,
    });
  };

  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <Textarea
        label="Question *"
        rows={3}
        value={text}
        onChange={(e) => setText(e.target.value)}
      />
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Input
          label="Category"
          value={category}
          onChange={(e) => setCategory(e.target.value)}
        />
        <Input
          label="Points"
          type="number"
          min={1}
          value={points}
          onChange={(e) => setPoints(Number(e.target.value) || 1)}
        />
        <Select
          label={`Difficulty (${difficulty.toFixed(2)})`}
          value={String(difficulty)}
          onChange={(e) => setDifficulty(Number(e.target.value))}
        >
          {[0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1].map((v) => (
            <option key={v} value={v}>
              {v.toFixed(1)}
            </option>
          ))}
        </Select>
      </div>

      <div className="flex flex-col gap-2">
        <label className="text-xs font-medium text-[var(--color-fg-muted)]">Options (mark correct one)</label>
        {options.map((o, idx) => (
          <div key={o.id} className="flex items-center gap-2">
            <input
              type="radio"
              name="correct"
              checked={correctId === o.id}
              onChange={() => setCorrectId(o.id)}
              className="h-4 w-4 accent-[#6366f1]"
            />
            <Input
              value={o.text}
              onChange={(e) =>
                setOptions((prev) =>
                  prev.map((p) => (p.id === o.id ? { ...p, text: e.target.value } : p)),
                )
              }
              placeholder={`Option ${idx + 1}`}
              className="flex-1"
            />
            {options.length > 2 && (
              <button
                type="button"
                onClick={() => removeOption(o.id)}
                className="text-[var(--color-fg-subtle)] hover:text-[var(--color-danger-fg)] p-1.5 rounded-md hover:bg-[var(--color-danger-soft)]"
                aria-label="Remove option"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            )}
          </div>
        ))}
        <Button
          type="button"
          variant="ghost"
          size="sm"
          leftIcon={<Plus className="h-4 w-4" />}
          onClick={addOption}
          className="self-start"
        >
          Add option
        </Button>
      </div>

      {error && (
        <p className="text-xs text-[var(--color-danger-fg)] bg-[var(--color-danger-soft)] border border-[rgba(244,63,94,0.25)] rounded-lg p-2">
          {error}
        </p>
      )}
      <div className="flex justify-end gap-2 mt-2">
        <Button variant="secondary" type="button" onClick={onCancel} disabled={loading}>
          Cancel
        </Button>
        <Button type="submit" loading={loading}>
          {submitLabel}
        </Button>
      </div>
    </form>
  );
}
