import axios from 'axios';
import { clearSession, getStoredToken } from '../utils/session';

const api = axios.create({
  baseURL: '/api',
  headers: { 'Content-Type': 'application/json' },
  timeout: 15_000,
});

// Attach token from localStorage on every request
api.interceptors.request.use((config) => {
  const token = getStoredToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Redirect to login when the session is rejected (missing/expired/invalid token).
// A 401 from the login call itself just means "wrong credentials": leave it to
// the login page to show the message. A hard redirect there reloads the page
// and wipes both the form and the error.
api.interceptors.response.use(
  (res) => res,
  (err: unknown) => {
    if (axios.isAxiosError(err) && err.response?.status === 401 && !err.config?.url?.endsWith('/auth/login')) {
      clearSession();
      window.location.href = '/login';
    }
    return Promise.reject(err);
  }
);

export default api;
