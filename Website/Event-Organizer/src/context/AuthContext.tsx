import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { organizerApi } from '../services/organizerApi';
import { tokenStorage } from '../services/apiClient';
import { OrganizerProfile, OrganizerUser } from '../types';

interface AuthContextValue {
  user: OrganizerUser | null;
  organizer: OrganizerProfile | null;
  loading: boolean;
  login: (identifier: string, password: string) => Promise<void>;
  demoLogin: () => Promise<void>;
  logout: (allDevices?: boolean) => Promise<void>;
  refreshSession: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<OrganizerUser | null>(null);
  const [organizer, setOrganizer] = useState<OrganizerProfile | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshSession = useCallback(async () => {
    try {
      const data = await organizerApi.me();
      setUser(data.user);
      setOrganizer(data.organizer);
    } catch {
      tokenStorage.clear();
      setUser(null);
      setOrganizer(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (tokenStorage.getAccessToken()) {
      void refreshSession();
    } else {
      setLoading(false);
    }
  }, [refreshSession]);

  const login = async (identifier: string, password: string) => {
    const data = await organizerApi.login({ identifier, password });
    tokenStorage.setTokens(data.accessToken, data.refreshToken);
    setUser(data.user);
    setOrganizer(data.organizer);
  };

  const demoLogin = async () => {
    const data = await organizerApi.demoLogin();
    tokenStorage.setTokens(data.accessToken, data.refreshToken);
    setUser(data.user);
    setOrganizer(data.organizer);
  };

  const logout = async (allDevices = false) => {
    try {
      await organizerApi.logout(allDevices);
    } catch {
      // ignore logout error if session already expired
    } finally {
      tokenStorage.clear();
      setUser(null);
      setOrganizer(null);
    }
  };

  return (
    <AuthContext.Provider value={{ user, organizer, loading, login, demoLogin, logout, refreshSession }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
