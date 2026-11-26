import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '';

export function getCookie(name) {
  let cookieValue = null;
  if (document.cookie && document.cookie !== '') {
    const cookies = document.cookie.split(';');
    for (let i = 0; i < cookies.length; i++) {
      const cookie = cookies[i].trim();
      if (cookie.substring(0, name.length + 1) === (name + '=')) {
        cookieValue = decodeURIComponent(cookie.substring(name.length + 1));
        break;
      }
    }
  }
  return cookieValue;
}

let cachedCsrfToken = null;

const api = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
  },
});

api.interceptors.request.use(
  (config) => {
    const method = config.method ? config.method.toUpperCase() : 'GET';
    if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(method)) {
      const token = getCookie('csrftoken') || cachedCsrfToken;
      if (token) {
        config.headers['X-CSRFToken'] = token;
      }
    }
    return config;
  },
  (error) => Promise.reject(error)
);

api.interceptors.response.use(
  (response) => response,
  (error) => {
    let message = 'An unexpected error occurred. Please try again.';
    if (error.response) {
      if (error.response.data && error.response.data.error) {
        message = error.response.data.error;
      } else if (error.response.data && error.response.data.detail) {
        message = error.response.data.detail;
      } else if (error.response.status === 401) {
        message = 'Your session has expired. Please sign in again.';
      } else if (error.response.status === 403) {
        message = 'CSRF validation failed or access forbidden. Please refresh and try again.';
      } else if (error.response.status === 404) {
        message = 'The requested resource was not found.';
      } else if (error.response.status >= 500) {
        message = 'Server encountered an error. Please try again later.';
      }
    } else if (error.request) {
      message = 'Unable to reach the server. Please check your connection.';
    }
    error.friendlyMessage = message;
    return Promise.reject(error);
  }
);

export async function fetchCsrfToken() {
  try {
    const res = await api.get('/api/auth/csrf/');
    if (res.data && res.data.csrfToken) {
      cachedCsrfToken = res.data.csrfToken;
    }
    return res.data;
  } catch (err) {
    console.warn('Could not fetch CSRF token:', err);
    return null;
  }
}

export default api;
