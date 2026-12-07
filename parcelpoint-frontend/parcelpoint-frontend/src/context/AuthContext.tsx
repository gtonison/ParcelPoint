import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { authApi } from '../api/auth';
import { ApiError, setUnauthorizedHandler } from '../api/client';
import { useToast } from './ToastContext';
import { tokenStorage } from '../utils/storage';
import type { User } from '../types';

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<User>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const { notify } = useToast();
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState<boolean>(() => Boolean(tokenStorage.get()));

  const logout = useCallback(() => {
    tokenStorage.clear();
    setUser(null);
  }, []);

  // Restore the session on first load.
  useEffect(() => {
    if (!tokenStorage.get()) return;
    let active = true;
    authApi
      .me()
      .then((u) => active && setUser(u))
      .catch((e: unknown) => {
        // Only discard the token when the backend says it is invalid.
        if (e instanceof ApiError && e.status === 401) tokenStorage.clear();
      })
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, []);

  // Any 401 on an authenticated request means the token expired or was revoked.
  useEffect(() => {
    setUnauthorizedHandler(() => {
      if (!tokenStorage.get()) return;
      logout();
      notify('info', 'Your session has expired. Please sign in again.');
    });
    return () => setUnauthorizedHandler(null);
  }, [logout, notify]);

  const login = useCallback(async (email: string, password: string) => {
    const { access_token } = await authApi.login(email, password);
    tokenStorage.set(access_token);
    try {
      const me = await authApi.me();
      setUser(me);
      return me;
    } catch (e) {
      tokenStorage.clear();
      throw e;
    }
  }, []);

  const value = useMemo(() => ({ user, loading, login, logout }), [user, loading, login, logout]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
