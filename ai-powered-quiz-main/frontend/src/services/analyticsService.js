import api, { fetchCsrfToken } from './api';

export const analyticsService = {
  async getWeaknessAnalysis() {
    const res = await api.get('/api/analytics/weaknesses/');
    return res.data;
  },

  async scheduleTest({ topic, difficulty = 'medium', count = 10, days = 2, reason = '' }) {
    await fetchCsrfToken();
    const res = await api.post('/api/analytics/schedule-test/', {
      topic,
      difficulty,
      count,
      days,
      reason,
    });
    return res.data;
  },

  async getScheduledTests() {
    const res = await api.get('/api/analytics/scheduled-tests/');
    return res.data;
  },

  async cancelScheduledTest(testId) {
    await fetchCsrfToken();
    const res = await api.post(`/api/analytics/scheduled-tests/${testId}/cancel/`);
    return res.data;
  },

  async completeScheduledTest(testId) {
    await fetchCsrfToken();
    const res = await api.post(`/api/analytics/scheduled-tests/${testId}/complete/`);
    return res.data;
  },

  async getOverallSummary() {
    const res = await api.get('/api/analytics/summary/');
    return res.data;
  },
};
