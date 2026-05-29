import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Input, Textarea } from '../ui/Input';
import { Select } from '../ui/Select';
import { Button } from '../ui/Button';
import { useCompanies } from '../../hooks/useCompanies';
import { usePractices } from '../../hooks/usePractices';
import type { AdminVacancyCreate } from '../../types/api';

const schema = z.object({
  job_name: z.string().trim().min(1, 'Job name is required'),
  job_description: z.string().trim().min(1, 'Description is required'),
  tag: z.string().trim().min(1, 'Tag is required'),
  start_date: z.string().min(1, 'Start date is required'),
  end_date: z.string().min(1, 'End date is required'),
  company_id: z.string().optional(),
  practice_id: z.string().optional(),
  is_available: z.boolean().optional(),
});

type FormValues = z.infer<typeof schema>;

interface Props {
  defaultValues?: Partial<FormValues>;
  onSubmit: (data: AdminVacancyCreate) => Promise<unknown> | void;
  onCancel: () => void;
  loading?: boolean;
  submitLabel?: string;
}

export function VacancyForm({
  defaultValues,
  onSubmit,
  onCancel,
  loading,
  submitLabel = 'Save vacancy',
}: Props) {
  const companies = useCompanies({ limit: 100 });
  const practices = usePractices({ limit: 100, is_valid: true });
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { is_available: true, ...defaultValues },
  });

  const submit = handleSubmit((values) =>
    onSubmit({
      job_name: values.job_name,
      job_description: values.job_description,
      tag: values.tag,
      start_date: values.start_date,
      end_date: values.end_date,
      company_id: values.company_id || undefined,
      practice_id: values.practice_id || null,
      is_available: values.is_available,
    }),
  );

  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <Input label="Job name *" error={errors.job_name?.message} {...register('job_name')} />
      <Textarea
        label="Description *"
        rows={5}
        error={errors.job_description?.message}
        {...register('job_description')}
      />
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Input label="Tag *" error={errors.tag?.message} {...register('tag')} />
        <Select label="Company" {...register('company_id')}>
          <option value="">— None —</option>
          {(companies.data?.items ?? []).map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </Select>
      </div>
      <Select label="Linked practice test" {...register('practice_id')}>
        <option value="">— None (HR picks one when confirming) —</option>
        {(practices.data?.items ?? []).map((p) => (
          <option key={p.practice_id} value={p.practice_id}>
            {p.title}
          </option>
        ))}
      </Select>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Input
          label="Start date *"
          type="date"
          error={errors.start_date?.message}
          {...register('start_date')}
        />
        <Input
          label="End date *"
          type="date"
          error={errors.end_date?.message}
          {...register('end_date')}
        />
      </div>
      <label className="flex items-center gap-2 text-sm text-[var(--color-fg-soft)]">
        <input
          type="checkbox"
          className="h-4 w-4 accent-[#6366f1]"
          {...register('is_available')}
        />
        Available
      </label>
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
