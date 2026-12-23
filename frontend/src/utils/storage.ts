import type { UserInfo } from '../types/auth';

const TOKEN_KEY = 'facilityops.token';
const USER_KEY = 'facilityops.user';

/**
 * Persists the JWT and user profile in localStorage so a page refresh keeps the session.
 * Trade-off: localStorage is readable by any script on the page, so the app must never render
 * untrusted HTML (React escapes text by default).
 */
export const authStorage = {
  getToken(): string | null {
    return localStorage.getItem(TOKEN_KEY);
  },
  setToken(token: string): void {
    localStorage.setItem(TOKEN_KEY, token);
  },
  getUser(): UserInfo | null {
    const raw = localStorage.getItem(USER_KEY);
    if (!raw) return null;
    try {
      return JSON.parse(raw) as UserInfo;
    } catch {
      return null;
    }
  },
  setUser(user: UserInfo): void {
    localStorage.setItem(USER_KEY, JSON.stringify(user));
  },
  clear(): void {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
  },
};
