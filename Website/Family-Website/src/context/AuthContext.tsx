import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { ENDPOINTS } from '../constants/endpoints';
import {
  BackendUser,
  UserRole,
  getFamilySideFromRole,
  isCompletedEventOwner,
  resolveUserRole,
} from '../constants/roles';
import { apiClient, isTokenExpired, registerSessionExpiredHandler, tokenStorage, unwrapData } from '../services/apiClient';
import { useTheme } from './ThemeContext';

interface AuthContextValue {
  user: BackendUser | null;
  role: UserRole | null;
  isAuthenticated: boolean;
  isBootstrapping: boolean;
  sessionExpired: boolean;
  login: (identifier: string, password: string) => Promise<UserRole>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue>({
  user: null,
  role: null,
  isAuthenticated: false,
  isBootstrapping: true,
  sessionExpired: false,
  login: async () => 'bride_family',
  logout: async () => {},
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const { setFamilySide } = useTheme();
  const [user, setUser] = useState<BackendUser | null>(null);
  const [role, setRole] = useState<UserRole | null>(null);
  const [isBootstrapping, setIsBootstrapping] = useState(true);
  const [sessionExpired, setSessionExpired] = useState(false);

  const applyAuthenticatedUser = useCallback(
    (nextUser: BackendUser | null) => {
      const resolved = resolveUserRole(nextUser);
      if (!nextUser || !resolved) {
        setUser(null);
        setRole(null);
        return null;
      }
      setUser(nextUser);
      setRole(resolved);
      setFamilySide(getFamilySideFromRole(resolved));
      return resolved;
    },
    [setFamilySide]
  );

  useEffect(() => {
    registerSessionExpiredHandler(() => {
      setUser(null);
      setRole(null);
      setSessionExpired(true);
    });

    const token = tokenStorage.getAccess();
    const refresh = tokenStorage.getRefresh();
    if (!token || (isTokenExpired(token) && isTokenExpired(refresh))) {
      tokenStorage.clear();
      setIsBootstrapping(false);
      return;
    }

    apiClient
      .get(ENDPOINTS.AUTH.ME)
      .then((res) => {
        const me = unwrapData<BackendUser>(res);
        applyAuthenticatedUser(me);
      })
      .catch(() => {
        tokenStorage.clear();
        setUser(null);
        setRole(null);
      })
      .finally(() => {
        setIsBootstrapping(false);
      });
  }, [applyAuthenticatedUser]);

  const login = async (identifier: string, password: string): Promise<UserRole> => {
    setSessionExpired(false);
    const res = await apiClient.post(ENDPOINTS.AUTH.LOGIN, {
      email: identifier.trim(),
      identifier: identifier.trim(),
      password,
    });
    const payload = unwrapData<{
      accessToken: string;
      refreshToken?: string;
      user: BackendUser;
    }>(res);
    const resolved = resolveUserRole(payload.user);
    if (!resolved) {
      if (isCompletedEventOwner(payload.user)) {
        throw new Error(
          'Your event has been completed. You can view your lifetime event and gift history through the Gift Project User Website or User Mobile Application.'
        );
      }
      throw new Error('No active Event Owner permissions found. Register an event in the Gift Project User app first.');
    }
    tokenStorage.setTokens(payload.accessToken, payload.refreshToken);
    applyAuthenticatedUser(payload.user);
    return resolved;
  };

  const logout = async () => {
    try {
      await apiClient.post(ENDPOINTS.AUTH.LOGOUT);
    } catch {
      // Clear local session regardless
    }
    tokenStorage.clear();
    setUser(null);
    setRole(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        role,
        isAuthenticated: Boolean(user && role),
        isBootstrapping,
        sessionExpired,
        login,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
