import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { api, clearToken, getToken, setToken } from '../lib/api';
import type { CompanyRef, LoginResponse, Role, UserProfileOut } from '../types/api';

interface AuthUser {
  id?: string;
  username: string;
  name: string;
  surname: string;
  role: Role;
  email?: string;
  age?: number;
  group_name?: string;
  avatar_url?: string;
  company_id?: string;
  company?: CompanyRef;
}

interface AuthContextValue {
  user: AuthUser | null;
  token: string | null;
  ready: boolean;
  login: (username: string, password: string) => Promise<AuthUser>;
  logout: () => void;
  refreshUser: () => Promise<AuthUser | null>;
  setUser: (next: AuthUser | null) => void;
}

const USER_KEY = 'auth_user';

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

const normalizeRole = (raw: UserProfileOut): Role => {
  const role = (raw.role || raw.userRole || 'USER') as Role;
  if (role === 'ADMIN' || role === 'SUPERADMIN' || role === 'USER') return role;
  return 'USER';
};

const toAuthUser = (profile: UserProfileOut): AuthUser => ({
  id: profile.id,
  username: profile.username,
  name: profile.name,
  surname: profile.surname,
  role: normalizeRole(profile),
  email: profile.email,
  age: profile.age,
  group_name: profile.group_name,
  avatar_url: profile.avatar_url,
  company_id: profile.company_id ?? profile.company?.id,
  company: profile.company,
});

const readStoredUser = (): AuthUser | null => {
  try {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? (JSON.parse(raw) as AuthUser) : null;
  } catch {
    return null;
  }
};

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setTokenState] = useState<string | null>(() => getToken());
  const [user, setUser] = useState<AuthUser | null>(() => readStoredUser());
  const [ready, setReady] = useState(false);

  // On boot, if we have a token but no user, fetch /users/me.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      if (token && !user) {
        try {
          const { data } = await api.get<UserProfileOut>('/users/me');
          if (cancelled) return;
          const authUser = toAuthUser(data);
          setUser(authUser);
          localStorage.setItem(USER_KEY, JSON.stringify(authUser));
        } catch {
          // 401 interceptor will redirect.
        }
      }
      if (!cancelled) setReady(true);
    })();
    return () => {
      cancelled = true;
    };
  }, [token, user]);

  const login = useCallback(async (username: string, password: string) => {
    const body = new URLSearchParams();
    body.set('username', username.trim());
    body.set('password', password);

    const { data } = await api.post<LoginResponse>('/auth/login', body, {
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    });

    if (!data.access_token) {
      throw new Error('Login response is missing an access token.');
    }

    setToken(data.access_token);
    setTokenState(data.access_token);

    // Prefer the profile returned by login (if backend includes it), otherwise GET /users/me.
    let profile: UserProfileOut;
    if (data.user) {
      profile = data.user;
    } else {
      const meRes = await api.get<UserProfileOut>('/users/me');
      profile = meRes.data;
    }

    const authUser = toAuthUser(profile);
    setUser(authUser);
    localStorage.setItem(USER_KEY, JSON.stringify(authUser));
    return authUser;
  }, []);

  const logout = useCallback(() => {
    clearToken();
    setUser(null);
    setTokenState(null);
  }, []);

  const refreshUser = useCallback(async () => {
    if (!token) return null;
    try {
      const { data } = await api.get<UserProfileOut>('/users/me');
      const authUser = toAuthUser(data);
      setUser(authUser);
      localStorage.setItem(USER_KEY, JSON.stringify(authUser));
      return authUser;
    } catch {
      return null;
    }
  }, [token]);

  const setUserExternal = useCallback((next: AuthUser | null) => {
    setUser(next);
    if (next) localStorage.setItem(USER_KEY, JSON.stringify(next));
    else localStorage.removeItem(USER_KEY);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({ user, token, ready, login, logout, refreshUser, setUser: setUserExternal }),
    [user, token, ready, login, logout, refreshUser, setUserExternal],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}

export const isAdminRole = (role?: Role | string | null): role is 'ADMIN' | 'SUPERADMIN' =>
  role === 'ADMIN' || role === 'SUPERADMIN';
