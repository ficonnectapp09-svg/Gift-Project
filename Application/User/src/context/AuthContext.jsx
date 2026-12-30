import React, { createContext, useContext, useEffect, useState } from 'react';
import { getStoredToken, registerSessionExpiredHandler, setStoredToken } from '../services/apiClient';
import { userApi } from '../services/userApi';

const AuthContext = createContext({
  user: null,
  isAuthenticated: false,
  isBootstrapping: true,
  pendingRoute: null,
  setPendingRoute: () => {},
  login: async () => {},
  demoLogin: async () => {},
  register: async () => {},
  logout: async () => {},
  updateUser: () => {},
});

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [isBootstrapping, setIsBootstrapping] = useState(true);
  const [pendingRoute, setPendingRoute] = useState(null);

  useEffect(() => {
    registerSessionExpiredHandler(() => {
      setUser(null);
    });
    (async () => {
      const token = await getStoredToken();
      if (!token) {
        setIsBootstrapping(false);
        return;
      }
      try {
        const me = await userApi.me();
        setUser(me);
      } catch {
        await setStoredToken(null);
      } finally {
        setIsBootstrapping(false);
      }
    })();
  }, []);

  const getInviteCtx = async () => {
    try {
      const AsyncStorage = require('@react-native-async-storage/async-storage').default;
      const raw = await AsyncStorage.getItem('gp_pending_invite');
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  };

  const login = async (identifier, password) => {
    const inviteCtx = await getInviteCtx();
    const res = await userApi.login(identifier, password, inviteCtx);
    if (res?.accessToken) {
      await setStoredToken(res.accessToken, res.refreshToken || null);
    }
    setUser(res?.user || null);
  };

  const demoLogin = async () => {
    const res = await userApi.demoLogin();
    if (res?.accessToken) {
      await setStoredToken(res.accessToken, res.refreshToken || null);
    }
    setUser(res?.user || null);
  };

  const register = async (payload) => {
    const inviteCtx = await getInviteCtx();
    const res = await userApi.register({ ...payload, ...inviteCtx });
    if (res?.accessToken) {
      await setStoredToken(res.accessToken, res.refreshToken || null);
    }
    setUser(res?.user || null);
  };

  const logout = async () => {
    try {
      await userApi.logout();
    } catch {
      // ignore
    }
    await setStoredToken(null);
    setUser(null);
  };

  const updateUser = (partial) => {
    setUser((prev) => (prev ? { ...prev, ...partial } : prev));
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: Boolean(user),
        isBootstrapping,
        pendingRoute,
        setPendingRoute,
        login,
        demoLogin,
        register,
        logout,
        updateUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
