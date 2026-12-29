import { useCallback, useMemo, useState, type ReactNode } from 'react';
import type { User } from '../types';
import { clearSession, loadSession, saveSession, type Session } from '../utils/session';
import { AuthContext, type AuthContextValue } from './AuthContext';

export function AuthProvider({ children }: { children: ReactNode }) {
  // Lazy initialiser: localStorage is read once, when the app mounts.
  const [session, setSession] = useState<Session | null>(loadSession);

  const login = useCallback((token: string, user: User) => {
    const next = { token, user };
    saveSession(next);
    setSession(next);
  }, []);

  const logout = useCallback(() => {
    clearSession();
    setSession(null);
  }, []);

  // Memoised so consumers re-render when the session changes, not every time
  // this provider's parent happens to render.
  const value = useMemo<AuthContextValue>(
    () => ({
      user: session?.user ?? null,
      token: session?.token ?? null,
      isAuthenticated: Boolean(session?.token),
      login,
      logout,
    }),
    [session, login, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
