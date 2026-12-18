import axios from 'axios';

const API_BASE_URL = (import.meta.env.VITE_API_URL || '').trim().replace(/\/+$/, '');
const FORCE_DEMO_MODE = import.meta.env.VITE_FORCE_DEMO_MODE === 'true';

/**
 * In-memory bearer token store.
 * Prefer HttpOnly cookies (via `withCredentials: true`) when supported by the backend.
 * If the backend issues a JSON bearer token instead of an HttpOnly cookie, it is kept
 * strictly in memory (never in localStorage and never logged) so long-lived credentials
 * are not exposed to XSS persistence. Limitation: an in-memory bearer token clears on
 * full page reload unless the backend also sets an HttpOnly session cookie.
 */
let memoryBearerToken = null;

export function setMemoryAuthToken(token) {
  memoryBearerToken = token || null;
}

export function getMemoryAuthToken() {
  return memoryBearerToken;
}

export function clearMemoryAuthToken() {
  memoryBearerToken = null;
}

export function hasConfiguredApiUrl() {
  return Boolean(API_BASE_URL) && !FORCE_DEMO_MODE;
}

export function getApiBaseUrl() {
  return API_BASE_URL;
}

// Event bus so AuthContext / App banner knows immediately when Demo Mode activates
const demoModeListeners = new Set();
let demoModeState = {
  active: FORCE_DEMO_MODE || !API_BASE_URL,
  reason: FORCE_DEMO_MODE
    ? 'Demo mode is enabled via VITE_FORCE_DEMO_MODE.'
    : !API_BASE_URL
    ? 'VITE_API_URL is not configured. Running with simulated concert data.'
    : '',
};

export function getDemoModeState() {
  return demoModeState;
}

export function subscribeDemoMode(listener) {
  demoModeListeners.add(listener);
  return () => demoModeListeners.delete(listener);
}

export function activateDemoMode(reason) {
  demoModeState = { active: true, reason };
  demoModeListeners.forEach((fn) => fn(demoModeState));
}

export function resetDemoMode() {
  if (FORCE_DEMO_MODE || !API_BASE_URL) return false;
  demoModeState = { active: false, reason: '' };
  demoModeListeners.forEach((fn) => fn(demoModeState));
  return true;
}

export function isNetworkUnavailableError(error) {
  if (!error) return false;
  if (!error.response) return true;
  return error.code === 'ERR_NETWORK' || error.code === 'ECONNABORTED';
}

export function normalizeApiError(error) {
  if (error?.isDemoError) {
    return error;
  }
  const status = error?.response?.status || error?.status || 0;
  const data = error?.response?.data || {};
  const message =
    data.message ||
    data.error ||
    (status === 0
      ? 'Unable to reach the concert booking server. Please check your connection.'
      : 'Something went wrong while communicating with the server.');
  const normalized = new Error(message);
  normalized.status = status;
  normalized.code = data.code || error?.code || 'API_ERROR';
  normalized.conflictSeatIds = data.conflictSeatIds || data.conflicts || [];
  normalized.details = data.details || null;
  return normalized;
}

export const axiosInstance = axios.create({
  baseURL: API_BASE_URL || undefined,
  timeout: 12000,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

axiosInstance.interceptors.request.use((config) => {
  if (memoryBearerToken) {
    config.headers = config.headers || {};
    config.headers.Authorization = `Bearer ${memoryBearerToken}`;
  }
  return config;
});
