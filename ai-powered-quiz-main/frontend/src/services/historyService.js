import api from './api';

export const historyService = {
  async getHistory() {
    const res = await api.get('/api/history/');
    return res.data;
  },

  async getAttemptDetail(attemptId) {
    const res = await api.get(`/api/history/${attemptId}/`);
    return res.data;
  },
};
