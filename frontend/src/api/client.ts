import axios, { AxiosError } from 'axios';
import { authStorage } from '../utils/storage';

/**
 * Base URL of the Spring Boot API (includes the /api prefix). Set VITE_API_BASE_URL at build time.
 * Falls back to the relative path /api, which works when Nginx serves the app and proxies /api.
 */
export const API_BASE_URL: string = import.meta.env.VITE_API_BASE_URL ?? '/api';

let unauthorizedHandler: (() => void) | null = null;

/** AuthContext registers a callback that clears the session when the server answers 401. */
export function setUnauthorizedHandler(handler: (() => void) | null): void {
  unauthorizedHandler = handler;
}

const client = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  headers: { 'Content-Type': 'application/json' },
  // Arrays become repeated parameters (sort=a,asc&sort=b,asc), which Spring Data expects.
  paramsSerializer: { indexes: null },
});

client.interceptors.request.use((config) => {
  const token = authStorage.getToken();
  if (token) {
    config.headers.set('Authorization', `Bearer ${token}`);
  }
  return config;
});

client.interceptors.response.use(
  (response) => response,
  (error: AxiosError) => {
    const isLoginRequest = error.config?.url?.includes('/auth/login') ?? false;
    if (error.response?.status === 401 && !isLoginRequest) {
      unauthorizedHandler?.();
    }
    return Promise.reject(error);
  },
);

export default client;
