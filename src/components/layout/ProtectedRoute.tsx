import { Navigate, useLocation } from 'react-router-dom';
import type { ReactNode } from 'react';
import { isAdminRole, useAuth } from '../../contexts/AuthContext';

export function ProtectedRoute({ children }: { children: ReactNode }) {
  const { token, user, ready } = useAuth();
  const location = useLocation();

  if (!ready) {
    return (
      <div className="min-h-screen grid place-items-center">
        <div className="flex items-center gap-3 text-[var(--color-fg-muted)] text-sm">
          <span className="h-2 w-2 rounded-full bg-[#6366f1] animate-pulse" />
          Loading workspace…
        </div>
      </div>
    );
  }

  if (!token) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  if (user && !isAdminRole(user.role)) {
    return (
      <div className="min-h-screen grid place-items-center px-6">
        <div className="text-center max-w-md">
          <h1 className="font-display text-2xl text-[var(--color-fg)] mb-2">Access denied</h1>
          <p className="text-sm text-[var(--color-fg-muted)]">
            This account doesn't have permission to access the admin panel.
          </p>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
