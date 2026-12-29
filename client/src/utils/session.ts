import type { User } from '../types';

// These two keys are the contract with sessions already stored in people's
// browsers: renaming them would silently sign everyone out.
const TOKEN_KEY = 'token';
const USER_KEY = 'user';

export interface Session {
  token: string;
  user: User;
}

/** Check data read back from localStorage, which TypeScript cannot vouch for. */
function isUser(value: unknown): value is User {
  if (typeof value !== 'object' || value === null) return false;
  const { id, name, email } = value as Partial<Record<keyof User, unknown>>;
  return typeof id === 'string' && typeof name === 'string' && typeof email === 'string';
}

export const getStoredToken = (): string | null => localStorage.getItem(TOKEN_KEY);

export function saveSession({ token, user }: Session): void {
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(USER_KEY, JSON.stringify(user));
}

export function clearSession(): void {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}

/**
 * The stored session, or null. Anything missing or malformed (hand-edited
 * storage, a shape from an older version) is cleared, so what is stored and
 * what the app believes cannot disagree.
 */
export function loadSession(): Session | null {
  try {
    const token = getStoredToken();
    const raw = localStorage.getItem(USER_KEY);
    if (token && raw) {
      const user: unknown = JSON.parse(raw);
      if (isUser(user)) return { token, user };
    }
  } catch {
    // Unreadable JSON: treat as signed out.
  }
  clearSession();
  return null;
}
