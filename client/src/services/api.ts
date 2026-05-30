import axios from 'axios';

// Use ?? (not ||) so VITE_API_URL='' (Railway same-origin) isn't overridden by fallback
// undefined → local dev fallback; '' → Railway same-origin; 'https://...' → Vercel→Railway
const API_URL: string = import.meta.env.VITE_API_URL !== undefined
  ? import.meta.env.VITE_API_URL
  : 'http://localhost:3001';

export const api = axios.create({
  baseURL: `${API_URL}/api`,
  timeout: 30000,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('qaygi_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem('qaygi_token');
      localStorage.removeItem('qaygi_user');
      window.location.href = '/app/login';
    }
    return Promise.reject(err);
  }
);

export const authApi = {
  hasUsers: () => api.get('/auth/has-users'),
  register: (data: { name: string; pin: string; date_of_birth?: string; emergency_contact?: string }) =>
    api.post('/auth/register', data),
  login: (data: { name: string; pin: string }) => api.post('/auth/login', data),
  me: () => api.get('/auth/me'),
  updateProfile: (data: object) => api.put('/auth/me', data),
};

export const medicationsApi = {
  list: () => api.get('/medications'),
  create: (data: object) => api.post('/medications', data),
  update: (id: number, data: object) => api.put(`/medications/${id}`, data),
  delete: (id: number) => api.delete(`/medications/${id}`),
  interactions: (id: number) => api.get(`/medications/${id}/interactions`),
};

export const scheduleApi = {
  today: () => api.get('/schedule/today'),
  upcoming: () => api.get('/schedule/upcoming'),
  takeDose: (id: number) => api.post(`/schedule/dose/${id}/take`),
  takeDoseConfirm: (id: number) => api.post(`/schedule/dose/${id}/take/confirm`),
  skipDose: (id: number, reason?: string) => api.post(`/schedule/dose/${id}/skip`, { reason }),
  history: (days?: number) => api.get(`/schedule/history${days ? `?days=${days}` : ''}`),
  generateToday: () => api.post('/schedule/generate-today'),
};

export const interactionsApi = {
  check: (medications: string[]) => api.post('/interactions/check', { medications }),
  all: () => api.get('/interactions/all'),
};

export const prescriptionsApi = {
  scan: (formData: FormData) => api.post('/prescriptions/scan', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
    timeout: 60000,
  }),
  list: () => api.get('/prescriptions'),
  review: (id: number) => api.put(`/prescriptions/${id}/review`),
};

export const analyticsApi = {
  adherence: (days?: number) => api.get(`/analytics/adherence${days ? `?days=${days}` : ''}`),
  streaks: () => api.get('/analytics/streaks'),
  missedDoses: () => api.get('/analytics/missed-doses'),
};

export const notificationsApi = {
  subscribe: (subscription: object) => api.post('/notifications/subscribe', subscription),
  unsubscribe: (endpoint: string) => api.delete('/notifications/subscribe', { data: { endpoint } }),
};

export const feedbackApi = {
  logEvent: (event_type: string, metadata?: object) =>
    api.post('/events', { event_type, metadata }).catch(() => {}),
  submitRating: (stars: number, comment: string, trigger: string) =>
    api.post('/ratings', { stars, comment, trigger }),
  submitStory: (name: string, story: string, can_use_as_testimonial: boolean) =>
    api.post('/stories', { name, story, can_use_as_testimonial }),
};
