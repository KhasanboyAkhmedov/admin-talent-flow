import { useEffect, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Eye, EyeOff, Lock, ShieldCheck, User } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { ThemeToggle } from '../components/ui/ThemeToggle';
import { isAdminRole, useAuth } from '../contexts/AuthContext';
import { apiErrorMessage } from '../lib/api';

const schema = z.object({
  username: z.string().trim().min(1, 'Username is required'),
  password: z.string().min(1, 'Password is required'),
});

type FormValues = z.infer<typeof schema>;

export default function LoginPage() {
  const { login, token, user, ready } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: { pathname: string } } | null)?.from?.pathname ?? '/admin/dashboard';
  const [showPassword, setShowPassword] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    setError,
  } = useForm<FormValues>({ resolver: zodResolver(schema) });

  useEffect(() => {
    if (!ready) return;
    if (token && user && isAdminRole(user.role)) navigate(from, { replace: true });
  }, [ready, token, user, from, navigate]);

  const onSubmit = async (values: FormValues) => {
    try {
      const authUser = await login(values.username, values.password);
      if (!isAdminRole(authUser.role)) {
        setError('root', { message: 'This account is not allowed to access the admin panel.' });
        return;
      }
      toast.success(`Welcome back, ${authUser.name}`);
      navigate(from, { replace: true });
    } catch (err) {
      const message = apiErrorMessage(err, 'Login failed.');
      setError('root', { message });
    }
  };

  return (
    <div className="min-h-screen grid place-items-center px-4 relative">
      <div className="absolute top-4 right-4">
        <ThemeToggle />
      </div>
      <div className="w-full max-w-md">
        <div className="flex justify-center mb-6">
          <div className="h-12 w-12 rounded-2xl bg-gradient-to-br from-[#6366f1] to-[#a855f7] grid place-items-center shadow-[0_10px_30px_-10px_rgba(99,102,241,0.6)]">
            <ShieldCheck className="h-6 w-6 text-white" />
          </div>
        </div>
        <div className="glass rounded-2xl p-8">
          <p className="text-[11px] uppercase tracking-[0.18em] text-[#6366f1] font-semibold text-center mb-2">
            Admin Access
          </p>
          <h1 className="font-display text-2xl text-[var(--color-fg)] text-center">Sign in to TalentFlow</h1>
          <p className="text-sm text-[var(--color-fg-muted)] text-center mt-1">
            Use an ADMIN or SUPERADMIN account.
          </p>

          <form className="mt-6 flex flex-col gap-4" onSubmit={handleSubmit(onSubmit)} noValidate>
            <Input
              label="Username"
              autoComplete="username"
              leftIcon={<User className="h-4 w-4" />}
              error={errors.username?.message}
              {...register('username')}
            />
            <Input
              label="Password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              leftIcon={<Lock className="h-4 w-4" />}
              rightIcon={
                <button
                  type="button"
                  className="text-[var(--color-fg-subtle)] hover:text-[var(--color-fg)]"
                  onClick={() => setShowPassword((s) => !s)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              }
              error={errors.password?.message}
              {...register('password')}
            />

            {errors.root?.message && (
              <div className="rounded-lg bg-[var(--color-danger-soft)] border border-[color:var(--color-danger)]/30 px-3 py-2 text-sm text-[var(--color-danger-fg)]">
                {errors.root.message}
              </div>
            )}

            <Button type="submit" size="lg" loading={isSubmitting} className="mt-2">
              Sign in
            </Button>
          </form>
        </div>
        <p className="text-center text-[11px] text-[var(--color-fg-subtle)] mt-4">
          Protected admin console · TalentFlow {new Date().getFullYear()}
        </p>
      </div>
    </div>
  );
}
