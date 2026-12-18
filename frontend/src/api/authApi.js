import {
  activateDemoMode,
  axiosInstance,
  clearMemoryAuthToken,
  getDemoModeState,
  isNetworkUnavailableError,
  normalizeApiError,
  setMemoryAuthToken,
} from './axiosInstance';
import { mockAdapter } from './mockAdapter';

export const SESSION_HINT_KEY = 'venuora_has_session';

function setSessionHint(active) {
  try {
    if (active) {
      localStorage.setItem(SESSION_HINT_KEY, '1');
    } else {
      localStorage.removeItem(SESSION_HINT_KEY);
    }
  } catch {
    // Ignore storage access errors
  }
}

export function hasSessionHint() {
  try {
    return localStorage.getItem(SESSION_HINT_KEY) === '1';
  } catch {
    return false;
  }
}

function normalizeUser(user) {
  if (!user) return null;
  return {
    ...user,
    id: user.id || user._id,
    fullName: user.fullName || user.name || user.email,
    name: user.name || user.fullName,
  };
}

function unwrapAuthPayload(raw) {
  const payload = raw?.data && typeof raw.data === 'object' ? raw.data : raw;
  const token = payload?.token || payload?.accessToken || raw?.token || null;
  if (token) {
    setMemoryAuthToken(token);
  }
  const user = normalizeUser(payload?.user || (payload?.email ? payload : null));
  if (user) {
    setSessionHint(true);
  }
  return { user, isDemo: false };
}

export const authApi = {
  async login({ email, password }) {
    if (getDemoModeState().active) {
      return mockAdapter.login({ email, password });
    }
    try {
      // Backend loginSchema uses .strict() and accepts only { email, password }
      const { data } = await axiosInstance.post('/api/auth/login', {
        email,
        password,
      });
      return unwrapAuthPayload(data);
    } catch (error) {
      if (isNetworkUnavailableError(error)) {
        activateDemoMode('Backend API unreachable. Signed into simulated Demo Mode.');
        return mockAdapter.login({ email, password });
      }
      throw normalizeApiError(error);
    }
  },

  async register({ fullName, email, password }) {
    if (getDemoModeState().active) {
      return mockAdapter.register({ fullName, email, password });
    }
    try {
      // Backend registerSchema uses .strict() and accepts only { name, email, password }
      const { data } = await axiosInstance.post('/api/auth/register', {
        name: fullName,
        email,
        password,
      });
      return unwrapAuthPayload(data);
    } catch (error) {
      if (isNetworkUnavailableError(error)) {
        activateDemoMode('Backend API unreachable. Registered inside simulated Demo Mode.');
        return mockAdapter.register({ fullName, email, password });
      }
      throw normalizeApiError(error);
    }
  },

  async getMe() {
    if (getDemoModeState().active) {
      return mockAdapter.getMe();
    }
    try {
      const { data } = await axiosInstance.get('/api/auth/me');
      return unwrapAuthPayload(data);
    } catch (error) {
      if (isNetworkUnavailableError(error)) {
        activateDemoMode('Backend API unreachable. Running with simulated concert data.');
        return mockAdapter.getMe();
      }
      if (error?.response?.status === 401) {
        setSessionHint(false);
        clearMemoryAuthToken();
      }
      throw normalizeApiError(error);
    }
  },

  async logout() {
    clearMemoryAuthToken();
    setSessionHint(false);
    mockAdapter.setCurrentUser(null);
    if (getDemoModeState().active) return;
    try {
      await axiosInstance.post('/api/auth/logout');
    } catch {
      // Ignore logout network failures
    }
  },
};
