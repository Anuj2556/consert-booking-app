import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { authApi, hasSessionHint } from '../api/authApi';
import {
  getDemoModeState,
  getMemoryAuthToken,
  resetDemoMode,
  subscribeDemoMode,
} from '../api/axiosInstance';
import { mockAdapter } from '../api/mockAdapter';

const AuthContext = createContext(null);
const DEMO_USER_SESSION_KEY = 'venuora_demo_profile';

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [demoMode, setDemoMode] = useState(() => getDemoModeState());

  useEffect(() => {
    return subscribeDemoMode((nextState) => {
      setDemoMode(nextState);
    });
  }, []);

  const bootstrapSession = useCallback(async () => {
    setLoading(true);
    try {
      const state = getDemoModeState();
      if (state.active) {
        const cachedDemo = sessionStorage.getItem(DEMO_USER_SESSION_KEY);
        if (cachedDemo) {
          const parsed = JSON.parse(cachedDemo);
          mockAdapter.setCurrentUser(parsed);
          setUser(parsed);
        } else {
          setUser(null);
        }
        return;
      }

      if (!getMemoryAuthToken() && !hasSessionHint()) {
        setUser(null);
        return;
      }

      const result = await authApi.getMe();
      setUser(result.user || null);
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    bootstrapSession();
  }, [bootstrapSession]);

  const login = async ({ email, password, rememberMe = false }) => {
    const res = await authApi.login({ email, password, rememberMe });
    setUser(res.user);
    if (res.isDemo && res.user) {
      sessionStorage.setItem(DEMO_USER_SESSION_KEY, JSON.stringify(res.user));
    }
    return res;
  };

  const register = async ({ fullName, email, password }) => {
    const res = await authApi.register({ fullName, email, password });
    setUser(res.user);
    if (res.isDemo && res.user) {
      sessionStorage.setItem(DEMO_USER_SESSION_KEY, JSON.stringify(res.user));
    }
    return res;
  };

  const logout = async () => {
    await authApi.logout();
    sessionStorage.removeItem(DEMO_USER_SESSION_KEY);
    setUser(null);
  };

  const tryReconnectLive = async () => {
    const switched = resetDemoMode();
    if (!switched) return false;
    await bootstrapSession();
    return !getDemoModeState().active;
  };

  const value = {
    user,
    loading,
    isAuthenticated: Boolean(user),
    isAdmin: user?.role === 'admin',
    demoMode,
    login,
    register,
    logout,
    tryReconnectLive,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
