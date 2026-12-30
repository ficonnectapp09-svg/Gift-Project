import React, { createContext, useContext, useEffect, useState } from 'react';
import { registerSessionExpiredHandler } from '../services/apiClient';
import { userApi } from '../services/userApi';

interface AuthContextValue {
  user: any | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (identifier: string, password: string) => Promise<void>;
  demoLogin: () => Promise<void>;
  register: (payload: { name: string; email: string; phone?: string; password: string }) => Promise<void>;
  logout: () => Promise<void>;
  updateUser: (partial: Record<string, unknown>) => void;
}

const AuthContext = createContext<AuthContextValue>({
  user: null,
  isAuthenticated: false,
  isLoading: true,
  login: async () => {},
  demoLogin: async () => {},
  register: async () => {},
  logout: async () => {},
  updateUser: () => {},
});

function isJwtExpired(token: string): boolean {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return true;
    const payload = JSON.parse(atob(parts[1].replace(/-/g, '+').replace(/_/g, '/')));
    return typeof payload.exp === 'number' && payload.exp * 1000 < Date.now() - 5000;
  } catch {
    return true;
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<any | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    registerSessionExpiredHandler(() => {
      setUser(null);
    });
    const token = localStorage.getItem('user_web_token');
    const refreshToken = localStorage.getItem('user_web_refresh_token');
    if (!token || (isJwtExpired(token) && !refreshToken)) {
      localStorage.removeItem('user_web_token');
      setIsLoading(false);
      return;
    }
    userApi
      .me()
      .then((u) => setUser(u))
      .catch(() => localStorage.removeItem('user_web_token'))
      .finally(() => setIsLoading(false));
  }, []);

  const getInviteCtx = () => {
    try {
      const raw = localStorage.getItem('gp_pending_invite');
      return raw ? JSON.parse(raw) : undefined;
    } catch {
      return undefined;
    }
  };

  const login = async (identifier: string, password: string) => {
    const res = await userApi.login(identifier, password, getInviteCtx());
    if (res?.accessToken) localStorage.setItem('user_web_token', res.accessToken);
    if (res?.refreshToken) localStorage.setItem('user_web_refresh_token', res.refreshToken);
    setUser(res?.user || null);
  };

  const demoLogin = async () => {
    const res = await userApi.demoLogin();
    if (res?.accessToken) localStorage.setItem('user_web_token', res.accessToken);
    if (res?.refreshToken) localStorage.setItem('user_web_refresh_token', res.refreshToken);
    setUser(res?.user || null);
  };

  const register = async (payload: { name: string; email: string; phone?: string; password: string }) => {
    const res = await userApi.register({ ...payload, ...(getInviteCtx() || {}) });
    if (res?.accessToken) localStorage.setItem('user_web_token', res.accessToken);
    if (res?.refreshToken) localStorage.setItem('user_web_refresh_token', res.refreshToken);
    setUser(res?.user || null);
  };

  const logout = async () => {
    try {
      await userApi.logout();
    } catch {
      // ignore
    }
    localStorage.removeItem('user_web_token');
    localStorage.removeItem('user_web_refresh_token');
    setUser(null);
  };

  const updateUser = (partial: Record<string, unknown>) => {
    setUser((prev: any) => (prev ? { ...prev, ...partial } : prev));
  };

  return (
    <AuthContext.Provider
      value={{ user, isAuthenticated: Boolean(user), isLoading, login, demoLogin, register, logout, updateUser }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
