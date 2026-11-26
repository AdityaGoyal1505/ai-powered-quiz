import api, { fetchCsrfToken } from './api';

export const quizService = {
  async getDashboard() {
    const res = await api.get('/api/dashboard/');
    return res.data;
  },

  async generateQuiz({ topic, difficulty, count }) {
    await fetchCsrfToken();
    const res = await api.post('/api/quizzes/generate/', {
      topic,
      difficulty,
      count: String(count),
    });
    return res.data;
  },

  async getQuiz(quizId) {
    const res = await api.get(`/api/quizzes/${quizId}/`);
    return res.data;
  },

  async submitQuiz(quizId, answers) {
    await fetchCsrfToken();
    const res = await api.post(`/api/quizzes/${quizId}/submit/`, { answers });
    return res.data;
  },

  async getQuizResult(quizId, attemptId = null) {
    const url = attemptId
      ? `/api/quizzes/${quizId}/result/?attempt_id=${attemptId}`
      : `/api/quizzes/${quizId}/result/`;
    const res = await api.get(url);
    return res.data;
  },
};
