import { useEffect, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import {
  AtSign,
  BadgeCheck,
  Building2,
  Camera,
  ImageOff,
  KeyRound,
  Mail,
  Save,
  Trash2,
  User as UserIcon,
  Users2,
} from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Card, CardHeader } from '../components/ui/Card';
import { Input } from '../components/ui/Input';
import { Modal } from '../components/ui/Modal';
import { PageHeader } from '../components/ui/PageHeader';
import { Skeleton } from '../components/ui/Skeleton';
import { Badge } from '../components/ui/Badge';
import { useAuth } from '../contexts/AuthContext';
import {
  useChangeMyPassword,
  useMyProfile,
  useRemoveMyAvatar,
  useUpdateMyProfile,
  useUploadMyAvatar,
} from '../hooks/useProfile';
import { apiErrorMessage, resolveAssetUrl } from '../lib/api';
import { initials } from '../lib/utils';
import type { UserProfileOut } from '../types/api';

const profileSchema = z.object({
  name: z.string().trim().min(1, 'First name is required.').max(30),
  surname: z.string().trim().min(1, 'Last name is required.').max(30),
  email: z
    .string()
    .trim()
    .email('Enter a valid email.')
    .max(100)
    .optional()
    .or(z.literal('')),
  // Keep age as a string in the form — number inputs return '' when cleared
  // and zod-resolver's generic plays nicer with a plain string. We coerce in
  // the submit handler.
  age: z
    .string()
    .trim()
    .refine(
      (v) => {
        if (v === '') return true;
        const n = Number(v);
        return Number.isInteger(n) && n >= 0 && n <= 150;
      },
      { message: 'Age must be 0 \u2013 150.' },
    )
    .optional(),
});

type ProfileFormValues = z.infer<typeof profileSchema>;

const passwordSchema = z
  .object({
    current_password: z.string().min(1, 'Required'),
    new_password: z.string().min(6, 'Min 6 characters').max(72),
    confirm: z.string().min(1, 'Required'),
  })
  .refine((v) => v.new_password === v.confirm, {
    path: ['confirm'],
    message: "Passwords don't match.",
  });

type PasswordFormValues = z.infer<typeof passwordSchema>;

const MAX_AVATAR_MB = 3;

export default function ProfilePage() {
  const { user: authUser, setUser } = useAuth();
  const profile = useMyProfile();
  const update = useUpdateMyProfile();
  const uploadAvatar = useUploadMyAvatar();
  const removeAvatar = useRemoveMyAvatar();
  const changePassword = useChangeMyPassword();
  const [passwordOpen, setPasswordOpen] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  // Single source of truth: fresh GET /users/me. Falls back to the cached
  // AuthContext user while the request is in flight.
  const me = profile.data ?? toProfile(authUser);
  const role = me?.role ?? me?.userRole ?? authUser?.role ?? 'USER';
  const avatarSrc = resolveAssetUrl(me?.avatar_url);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isDirty },
  } = useForm<ProfileFormValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      name: me?.name ?? '',
      surname: me?.surname ?? '',
      email: me?.email ?? '',
      age: me?.age != null ? String(me.age) : '',
    },
  });

  // Re-sync the form when the profile request resolves.
  useEffect(() => {
    if (!me) return;
    reset({
      name: me.name ?? '',
      surname: me.surname ?? '',
      email: me.email ?? '',
      age: me.age != null ? String(me.age) : '',
    });
  }, [me?.name, me?.surname, me?.email, me?.age, reset]);

  const onSubmit = async (values: ProfileFormValues) => {
    try {
      const ageNum = values.age && values.age.trim() !== '' ? Number(values.age) : undefined;
      const payload = {
        name: values.name,
        surname: values.surname,
        email: values.email || undefined,
        age: typeof ageNum === 'number' && !Number.isNaN(ageNum) ? ageNum : undefined,
      };
      const updated = await update.mutateAsync(payload);
      // Keep the AuthContext (header avatar, role badge, etc.) in sync.
      if (authUser) {
        setUser({
          ...authUser,
          name: updated.name,
          surname: updated.surname,
          email: updated.email,
          age: updated.age,
        });
      }
      toast.success('Profile updated.');
    } catch (err) {
      toast.error(apiErrorMessage(err, 'Could not update profile.'));
    }
  };

  const onAvatarPicked = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > MAX_AVATAR_MB * 1024 * 1024) {
      toast.error(`Avatar must be smaller than ${MAX_AVATAR_MB} MB.`);
      return;
    }
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      toast.error('Only PNG, JPEG, or WEBP images are supported.');
      return;
    }
    try {
      const updated = await uploadAvatar.mutateAsync(file);
      if (authUser) setUser({ ...authUser, avatar_url: updated.avatar_url });
      toast.success('Avatar updated.');
    } catch (err) {
      toast.error(apiErrorMessage(err, 'Avatar upload failed.'));
    }
  };

  const onAvatarRemove = async () => {
    try {
      const updated = await removeAvatar.mutateAsync();
      if (authUser) setUser({ ...authUser, avatar_url: updated.avatar_url });
      toast.success('Avatar removed.');
    } catch (err) {
      toast.error(apiErrorMessage(err, 'Could not remove avatar.'));
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="My Profile"
        description="Manage your account information, password, and profile picture."
      />

      {profile.isLoading && !profile.data ? (
        <ProfileSkeleton />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Identity card */}
          <Card className="lg:col-span-1">
            <div className="flex flex-col items-center text-center gap-4">
              <div className="relative">
                {avatarSrc ? (
                  <img
                    src={avatarSrc}
                    alt={me?.name ?? 'Avatar'}
                    className="h-28 w-28 rounded-2xl object-cover ring-2 ring-[var(--color-border-strong)]"
                  />
                ) : (
                  <div className="h-28 w-28 rounded-2xl bg-gradient-to-br from-[#6366f1] to-[#a855f7] grid place-items-center text-white text-2xl font-display font-semibold ring-2 ring-[var(--color-border-strong)]">
                    {initials(`${me?.name ?? ''} ${me?.surname ?? ''}` || me?.username || '?')}
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  disabled={uploadAvatar.isPending}
                  className="absolute -bottom-2 -right-2 h-9 w-9 rounded-full bg-[var(--color-surface-1)] border border-[var(--color-border-strong)] grid place-items-center text-[var(--color-fg)] hover:bg-[var(--color-surface-2)] shadow-md disabled:opacity-50"
                  title="Change avatar"
                  aria-label="Change avatar"
                >
                  <Camera className="h-4 w-4" />
                </button>
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  className="hidden"
                  onChange={onAvatarPicked}
                />
              </div>

              <div className="space-y-1">
                <h2 className="font-display text-xl text-[var(--color-fg)]">
                  {me?.name} {me?.surname}
                </h2>
                <p className="text-sm text-[var(--color-fg-muted)]">@{me?.username}</p>
              </div>

              <div className="flex flex-wrap gap-1.5 justify-center">
                <Badge tone={role === 'SUPERADMIN' ? 'accent' : role === 'ADMIN' ? 'success' : 'muted'}>
                  <BadgeCheck className="h-3 w-3 mr-1" />
                  {role}
                </Badge>
                {me?.group_name && (
                  <Badge tone="muted">
                    <Users2 className="h-3 w-3 mr-1" />
                    {me.group_name}
                  </Badge>
                )}
                {me?.company?.name && (
                  <Badge tone="muted">
                    <Building2 className="h-3 w-3 mr-1" />
                    {me.company.name}
                  </Badge>
                )}
              </div>

              <div className="w-full pt-4 border-t border-[var(--color-border)] flex flex-col gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  className="w-full"
                  leftIcon={<KeyRound className="h-4 w-4" />}
                  onClick={() => setPasswordOpen(true)}
                >
                  Change password
                </Button>
                {avatarSrc && (
                  <Button
                    variant="ghost"
                    size="sm"
                    className="w-full text-[var(--color-fg-muted)]"
                    loading={removeAvatar.isPending}
                    onClick={onAvatarRemove}
                    leftIcon={<ImageOff className="h-4 w-4" />}
                  >
                    Remove avatar
                  </Button>
                )}
              </div>
            </div>
          </Card>

          {/* Edit form */}
          <Card className="lg:col-span-2">
            <CardHeader
              title="Account details"
              description="Update your personal information visible across TalentFlow."
            />
            <form
              className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4"
              onSubmit={handleSubmit(onSubmit)}
              noValidate
            >
              <Input
                label="First name"
                leftIcon={<UserIcon className="h-4 w-4" />}
                error={errors.name?.message}
                {...register('name')}
              />
              <Input
                label="Last name"
                leftIcon={<UserIcon className="h-4 w-4" />}
                error={errors.surname?.message}
                {...register('surname')}
              />
              <Input
                label="Email"
                type="email"
                leftIcon={<Mail className="h-4 w-4" />}
                error={errors.email?.message}
                {...register('email')}
              />
              <Input
                label="Age"
                type="number"
                inputMode="numeric"
                error={errors.age?.message}
                {...register('age')}
              />
              <div className="sm:col-span-2 flex flex-col gap-2">
                <label className="text-xs font-medium text-[var(--color-fg-muted)]">Username</label>
                <div className="flex items-center gap-2 h-10 px-3 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface-2)] text-sm text-[var(--color-fg-muted)]">
                  <AtSign className="h-4 w-4 text-[var(--color-fg-subtle)]" />
                  <span className="font-mono">{me?.username}</span>
                  <span className="ml-auto text-[11px] text-[var(--color-fg-subtle)]">Read-only</span>
                </div>
              </div>
              <div className="sm:col-span-2 flex justify-end gap-2 pt-2">
                <Button
                  variant="secondary"
                  type="button"
                  disabled={!isDirty || update.isPending}
                  onClick={() => reset()}
                >
                  Reset
                </Button>
                <Button
                  type="submit"
                  loading={update.isPending}
                  disabled={!isDirty}
                  leftIcon={<Save className="h-4 w-4" />}
                >
                  Save changes
                </Button>
              </div>
            </form>
          </Card>
        </div>
      )}

      <PasswordModal
        open={passwordOpen}
        onClose={() => setPasswordOpen(false)}
        onSubmit={async (values) => {
          try {
            await changePassword.mutateAsync({
              current_password: values.current_password,
              new_password: values.new_password,
            });
            toast.success('Password updated.');
            setPasswordOpen(false);
          } catch (err) {
            toast.error(apiErrorMessage(err, 'Could not change password.'));
            throw err;
          }
        }}
      />
    </div>
  );
}

function ProfileSkeleton() {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <Card className="lg:col-span-1">
        <div className="flex flex-col items-center gap-4">
          <Skeleton className="h-28 w-28 rounded-2xl" />
          <Skeleton className="h-5 w-40" />
          <Skeleton className="h-4 w-24" />
        </div>
      </Card>
      <Card className="lg:col-span-2">
        <div className="grid grid-cols-2 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-12" />
          ))}
        </div>
      </Card>
    </div>
  );
}

function PasswordModal({
  open,
  onClose,
  onSubmit,
}: {
  open: boolean;
  onClose: () => void;
  onSubmit: (values: PasswordFormValues) => Promise<void>;
}) {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<PasswordFormValues>({
    resolver: zodResolver(passwordSchema),
  });

  useEffect(() => {
    if (!open) reset();
  }, [open, reset]);

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Change password"
      description="Enter your current password and choose a new one."
      size="sm"
    >
      <form
        className="flex flex-col gap-4"
        onSubmit={handleSubmit(async (values) => {
          try {
            await onSubmit(values);
          } catch {
            /* error toasted upstream */
          }
        })}
        noValidate
      >
        <Input
          label="Current password"
          type="password"
          autoComplete="current-password"
          leftIcon={<KeyRound className="h-4 w-4" />}
          error={errors.current_password?.message}
          {...register('current_password')}
        />
        <Input
          label="New password"
          type="password"
          autoComplete="new-password"
          leftIcon={<KeyRound className="h-4 w-4" />}
          error={errors.new_password?.message}
          {...register('new_password')}
        />
        <Input
          label="Confirm new password"
          type="password"
          autoComplete="new-password"
          leftIcon={<KeyRound className="h-4 w-4" />}
          error={errors.confirm?.message}
          {...register('confirm')}
        />
        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="secondary" onClick={onClose} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button type="submit" loading={isSubmitting}>
            Update password
          </Button>
        </div>
      </form>
    </Modal>
  );
}

/** Adapt cached AuthUser into the same shape as the API profile. */
function toProfile(
  authUser: ReturnType<typeof useAuth>['user'],
): UserProfileOut | undefined {
  if (!authUser) return undefined;
  return {
    id: authUser.id,
    name: authUser.name,
    surname: authUser.surname,
    username: authUser.username,
    age: authUser.age,
    email: authUser.email,
    role: authUser.role,
    group_name: authUser.group_name,
    avatar_url: authUser.avatar_url,
    company_id: authUser.company_id,
    company: authUser.company,
  };
}
