import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Input } from '../ui/Input';
import { Select } from '../ui/Select';
import { Button } from '../ui/Button';
import type { AdminUserCreate, Role } from '../../types/api';
import { useCompanies } from '../../hooks/useCompanies';

const schema = z.object({
  name: z.string().trim().min(1, 'Name is required'),
  surname: z.string().trim().min(1, 'Surname is required'),
  email: z.string().trim().email('Valid email is required'),
  username: z.string().trim().optional(),
  password: z.string().optional(),
  age: z.string().optional(),
  role: z.enum(['USER', 'ADMIN', 'SUPERADMIN']),
  group_name: z.string().trim().optional(),
  company_id: z.string().trim().optional(),
});

type FormValues = z.infer<typeof schema>;

interface UserFormProps {
  onSubmit: (data: AdminUserCreate) => Promise<unknown> | void;
  onCancel: () => void;
  loading?: boolean;
  defaultValues?: Partial<FormValues>;
}

export function UserForm({ onSubmit, onCancel, loading, defaultValues }: UserFormProps) {
  const companies = useCompanies({ limit: 100 });
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { role: 'USER', ...defaultValues },
  });

  const submit = handleSubmit((values) => {
    const ageNum = values.age ? Number(values.age) : undefined;
    const payload: AdminUserCreate = {
      name: values.name,
      surname: values.surname,
      email: values.email,
      role: values.role as Role,
      username: values.username || undefined,
      password: values.password || undefined,
      age: ageNum && Number.isFinite(ageNum) ? ageNum : undefined,
      group_name: values.group_name || undefined,
      company_id: values.company_id || undefined,
    };
    return onSubmit(payload);
  });

  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Input label="Name *" error={errors.name?.message} {...register('name')} />
        <Input label="Surname *" error={errors.surname?.message} {...register('surname')} />
      </div>
      <Input
        label="Email *"
        type="email"
        error={errors.email?.message}
        {...register('email')}
      />
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Input
          label="Username"
          hint="Auto-generated if empty"
          error={errors.username?.message}
          {...register('username')}
        />
        <Input
          label="Password"
          type="password"
          hint="Auto-generated if empty"
          error={errors.password?.message}
          {...register('password')}
        />
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Input
          label="Age"
          type="number"
          inputMode="numeric"
          {...register('age')}
        />
        <Select label="Role" {...register('role')}>
          <option value="USER">USER</option>
          <option value="ADMIN">ADMIN</option>
          <option value="SUPERADMIN">SUPERADMIN</option>
        </Select>
        <Input label="Group" placeholder="e.g. Cohort-2024" {...register('group_name')} />
      </div>
      <Select label="Company" {...register('company_id')}>
        <option value="">— None —</option>
        {(companies.data?.items ?? []).map((c) => (
          <option key={c.id} value={c.id}>
            {c.name}
          </option>
        ))}
      </Select>
      <div className="flex justify-end gap-2 mt-2">
        <Button variant="secondary" type="button" onClick={onCancel} disabled={loading}>
          Cancel
        </Button>
        <Button type="submit" loading={loading}>
          Save user
        </Button>
      </div>
    </form>
  );
}
