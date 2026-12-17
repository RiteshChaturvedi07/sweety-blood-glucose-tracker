import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { ApiClientError, authApi, setUnauthorizedHandler } from '../services/api';
import type { User } from '../types/index';

interface AuthContextValue {
  user: User | null;
  isLoading: boolean;
  sessionMessage: string | null;
  clearSessionMessage: () => void;
  login: (email: string, password: string) => Promise<void>;
  register: (data: {
    name: string;
    email: string;
    password: string;
    confirmPassword: string;
  }) => Promise<void>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

let inFlightSessionRequest: Promise<{ authenticated: boolean; user: User | null }> | null = null;

function fetchSessionDeduped() {
  if (!inFlightSessionRequest) {
    inFlightSessionRequest = authApi.session().finally(() => {
      inFlightSessionRequest = null;
    });
  }
  return inFlightSessionRequest;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [sessionMessage, setSessionMessage] = useState<string | null>(null);

  const clearSessionMessage = useCallback(() => {
    setSessionMessage(null);
  }, []);

  useEffect(() => {
    setUnauthorizedHandler((message) => {
      setUser(null);
      setSessionMessage(message || 'Your session has expired. Please sign in again.');
    });
    return () => {
      setUnauthorizedHandler(null);
    };
  }, []);

  const refreshUser = useCallback(async () => {
    try {
      const response = await fetchSessionDeduped();
      setUser(response?.authenticated && response?.user ? response.user : null);
    } catch {
      setUser(null);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    void fetchSessionDeduped()
      .then((response) => {
        if (!active) return;
        setUser(response?.authenticated && response?.user ? response.user : null);
      })
      .catch(() => {
        if (!active) return;
        setUser(null);
      })
      .finally(() => {
        if (active) {
          setIsLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, []);

  const verifyCookieSession = useCallback(async (action: 'login' | 'register') => {
    const session = await authApi.session();
    if (!session.authenticated || !session.user) {
      setUser(null);
      throw new ApiClientError(
        401,
        'SESSION_COOKIE_BLOCKED',
        action === 'register'
          ? 'Your account was created, but your browser did not store the session cookie (common in embedded preview frames). Please open Sweety directly in a standalone browser tab and sign in.'
          : 'Your credentials were accepted, but your browser did not store the session cookie (common in embedded preview frames). Please open Sweety directly in a standalone browser tab and sign in.',
      );
    }
    setSessionMessage(null);
    setUser(session.user);
  }, []);

  const login = useCallback(
    async (email: string, password: string) => {
      await authApi.login({ email, password });
      await verifyCookieSession('login');
    },
    [verifyCookieSession],
  );

  const register = useCallback(
    async (data: { name: string; email: string; password: string; confirmPassword: string }) => {
      await authApi.register(data);
      await verifyCookieSession('register');
    },
    [verifyCookieSession],
  );

  const logout = useCallback(async () => {
    try {
      await authApi.logout();
    } finally {
      setUser(null);
      setSessionMessage(null);
    }
  }, []);

  const value = useMemo(
    () => ({
      user,
      isLoading,
      sessionMessage,
      clearSessionMessage,
      login,
      register,
      logout,
      refreshUser,
    }),
    [user, isLoading, sessionMessage, clearSessionMessage, login, register, logout, refreshUser],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside an AuthProvider.');
  }
  return ctx;
}
