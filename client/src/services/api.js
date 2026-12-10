import axios from 'axios';

const TOKEN_KEY = 'resumate_token';
const REGISTERED_FLAG_KEY = 'resumate_has_registered';

export function hasRegisteredOnDevice() {
  return localStorage.getItem(REGISTERED_FLAG_KEY) === 'true';
}

export function markRegisteredOnDevice() {
  localStorage.setItem(REGISTERED_FLAG_KEY, 'true');
}

export function clearRegisteredOnDevice() {
  localStorage.removeItem(REGISTERED_FLAG_KEY);
}

const DEFAULT_API_BASE_URL = import.meta.env.PROD
  ? 'https://resumate-ai-backend-w5yk.onrender.com/api'
  : 'http://localhost:5000/api';

export const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || DEFAULT_API_BASE_URL,
  timeout: 60000,
  headers: {
    'Content-Type': 'application/json',
  },
});

export function getStoredToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function setStoredToken(token) {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
}

apiClient.interceptors.request.use(
  (config) => {
    const token = getStoredToken();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      const requestUrl = error.config?.url || '';
      const isAuthAttempt =
        requestUrl.includes('/auth/login') || requestUrl.includes('/auth/register');

      if (!isAuthAttempt) {
        setStoredToken(null);
        window.dispatchEvent(new CustomEvent('resumate:unauthorized'));
      }
    }
    return Promise.reject(error);
  }
);

/**
 * Extract a user-friendly error message and optional field errors from an Axios error.
 */
export function extractApiError(error, fallbackMessage = 'Something went wrong. Please try again.') {
  if (error.response?.data) {
    return {
      message: error.response.data.message || fallbackMessage,
      errors: error.response.data.errors || null,
      status: error.response.status,
    };
  }
  if (error.request) {
    return {
      message:
        'Unable to reach the server. If the backend service is waking up, please wait a few seconds and try again.',
      errors: null,
      status: 0,
    };
  }
  return {
    message: error.message || fallbackMessage,
    errors: null,
    status: 0,
  };
}

