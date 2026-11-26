import api, { fetchCsrfToken } from './api';

export const authService = {
  async getMe() {
    const res = await api.get('/api/auth/me/');
    return res.data;
  },

  async login(username, password) {
    await fetchCsrfToken();
    const res = await api.post('/api/auth/login/', { username, password });
    return res.data;
  },

  async register(username, password1, password2) {
    await fetchCsrfToken();
    const res = await api.post('/api/auth/register/', {
      username,
      password1,
      password2,
    });
    return res.data;
  },

  async logout() {
    await fetchCsrfToken();
    const res = await api.post('/api/auth/logout/');
    return res.data;
  },
};
