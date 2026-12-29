import { createContext } from 'react';
import type { User } from '../types';

export interface AuthContextValue {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  login: (token: string, user: User) => void;
  logout: () => void;
}

/**
 * Only the context object lives here, with no component. React fast refresh
 * needs a component file to export nothing but components, so the provider
 * (AuthProvider.tsx) and the hook (hooks/useAuth.ts) are kept in files of
 * their own and both import this one.
 */
export const AuthContext = createContext<AuthContextValue | null>(null);
