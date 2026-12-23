import { createContext, useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { authApi } from '../api/auth';
import { setUnauthorizedHandler } from '../api/client';
import type { UserInfo } from '../types/auth';
import { isTokenExpired } from '../utils/jwt';
import { authStorage } from '../utils/storage';

export interface AuthContextValue {
  user: UserInfo | null;
  isAuthenticated: boolean;
  /** ADMIN and MANAGER may create, edit and delete (matches the backend @PreAuthorize rules). */
  canWrite: boolean;
  /** ADMIN, MANAGER and TECHNICIAN may start and complete work orders (technicians: their own only). */
  canWork: boolean;
  /** True after the server rejected the token; the login page shows a hint. */
  sessionExpired: boolean;
  login: (username: string, password: string) => Promise<void>;
  logout: () => void;
}

export const AuthContext = createContext<AuthContextValue | undefined>(undefined);

interface Session {
  token: string | null;
  user: UserInfo | null;
}

function loadSession(): Session {
  const token = authStorage.getToken();
  const user = authStorage.getUser();
  if (token && user && !isTokenExpired(token)) {
    return { token, user };
  }
  authStorage.clear();
  return { token: null, user: null };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session>(loadSession);
  const [sessionExpired, setSessionExpired] = useState(false);

  const logout = useCallback(() => {
    authStorage.clear();
    setSession({ token: null, user: null });
  }, []);

  // Any 401 from the API (expired or invalid token) ends the session.
  useEffect(() => {
    setUnauthorizedHandler(() => {
      authStorage.clear();
      setSession({ token: null, user: null });
      setSessionExpired(true);
    });
    return () => setUnauthorizedHandler(null);
  }, []);

  const login = useCallback(async (username: string, password: string) => {
    const response = await authApi.login({ username, password });
    authStorage.setToken(response.token);
    authStorage.setUser(response.user);
    setSessionExpired(false);
    setSession({ token: response.token, user: response.user });
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user: session.user,
      isAuthenticated: session.token !== null && session.user !== null,
      canWrite: session.user?.role === 'ADMIN' || session.user?.role === 'MANAGER',
      canWork:
        session.user?.role === 'ADMIN' || session.user?.role === 'MANAGER' || session.user?.role === 'TECHNICIAN',
      sessionExpired,
      login,
      logout,
    }),
    [session, sessionExpired, login, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
