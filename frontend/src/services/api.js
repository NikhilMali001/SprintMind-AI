import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
  withCredentials: true,
});

// Attach JWT token to every request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Handle 401 globally
api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem('token');
      const pathname = window.location.pathname;
      const authPaths = ['/login', '/register', '/forgot-password', '/reset-password'];
      if (!authPaths.includes(pathname)) {
        window.location.href = '/login';
      }
    }
    return Promise.reject(err);
  }
);

export default api;

// ── Named helpers ─────────────────────────────────────────────────────────────
export const authAPI = {
  register: (data) => api.post('/auth/register', data),
  login: (data) => api.post('/auth/login', data),
  forgotPassword: (data) => api.post('/auth/forgot-password', data),
  resetPassword: (data) => api.post('/auth/reset-password', data),
  verifyEmail: (token) => api.get(`/auth/verify-email?token=${token}`),
  me: () => api.get('/auth/me'),
  updateProfile: (data) => api.patch('/auth/profile', data),
  updatePassword: (data) => api.patch('/auth/update-password', data),
};

export const sprintAPI = {
  getAll: (projectId) => api.get('/sprints', { params: { project: projectId } }),
  get: (id) => api.get(`/sprints/${id}`),
  create: (data) => api.post('/sprints', data),
  update: (id, data) => api.patch(`/sprints/${id}`, data),
  start: (id) => api.post(`/sprints/${id}/start`),
  complete: (id) => api.post(`/sprints/${id}/complete`),
  getBurndown: (id) => api.get(`/sprints/${id}/burndown`),
};

export const projectAPI = {
  getAll: () => api.get('/projects'),
  get: (id) => api.get(`/projects/${id}`),
  create: (data) => api.post('/projects', data),
};

export const taskAPI = {
  getAll: (params) => api.get('/tasks', { params }),
  get: (id) => api.get(`/tasks/${id}`),
  create: (data) => api.post('/tasks', data),
  update: (id, data) => api.patch(`/tasks/${id}`, data),
  move: (id, data) => api.patch(`/tasks/${id}/move`, data),
  delete: (id) => api.delete(`/tasks/${id}`),
  addComment: (id, text) => api.post(`/tasks/${id}/comments`, { text }),
  bulkAssign: (assignments) => api.post('/tasks/bulk-assign', { assignments }),
};

export const userAPI = {
  getAll: (projectId) => api.get('/users', { params: { project: projectId } }),
  get: (id) => api.get(`/users/${id}`),
  update: (id, data) => api.patch(`/users/${id}`, data),
  joinProject: (id, projectId) => api.patch(`/users/${id}/join-project`, { projectId }),
};

export const meetingAPI = {
  getAll: (params) => api.get('/meetings', { params }),
  create: (data) => api.post('/meetings', data),
  update: (id, data) => api.patch(`/meetings/${id}`, data),
  rsvp: (id, status) => api.patch(`/meetings/${id}/rsvp`, { status }),
  delete: (id) => api.delete(`/meetings/${id}`),
};

export const aiAPI = {
  planSprint: (data) => api.post('/ai/plan-sprint', data),
  assignTask: (data) => api.post('/ai/assign-task', data),
  scheduleMeetings: (data) => api.post('/ai/schedule-meetings', data),
  analyzeRisks: (data) => api.post('/ai/analyze-risks', data),
  analyzeFeedback: (data) => api.post('/ai/analyze-feedback', data),
  assignmentFeedback: (data) => api.post('/ai/assignment-feedback', data),
};

export const feedbackAPI = {
  getAll: (params) => api.get('/feedback', { params }),
  create: (data) => api.post('/feedback', data),
  delete: (id) => api.delete(`/feedback/${id}`),
};
