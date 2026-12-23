import axios from 'axios';

const baseURL = import.meta.env.VITE_API_URL || 'http://localhost:5001/api';

// In-memory CSRF token fallback for cross-origin deployments (e.g. Vercel -> Render)
// where document.cookie cannot read cookies set on the API domain.
let inMemoryCsrfToken = '';

function getCookie(name) {
  if (typeof document === 'undefined') return '';
  const match = document.cookie.match(new RegExp(`(^| )${name}=([^;]+)`));
  return match ? decodeURIComponent(match[2]) : '';
}

const api = axios.create({
  baseURL,
  timeout: 10000,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const method = (config.method || 'get').toUpperCase();
  if (!['GET', 'HEAD', 'OPTIONS'].includes(method)) {
    const csrfToken = getCookie('ecotrack_csrf') || inMemoryCsrfToken;
    if (csrfToken) {
      config.headers['X-CSRF-Token'] = csrfToken;
    }
  }
  return config;
});

api.interceptors.response.use((response) => {
  if (response?.data?.csrfToken) {
    inMemoryCsrfToken = response.data.csrfToken;
  }
  const url = response?.config?.url || '';
  if (url.includes('/auth/logout')) {
    inMemoryCsrfToken = '';
  }
  return response;
});

export async function fetchHealthStatus() {
  const { data } = await api.get('/health');
  return data;
}

export async function registerUser(payload) {
  const { data } = await api.post('/auth/register', payload);
  return data;
}

export async function loginUser(payload) {
  const { data } = await api.post('/auth/login', payload);
  return data;
}

export async function logoutUser() {
  const { data } = await api.post('/auth/logout');
  return data;
}

export async function fetchCurrentUser() {
  const { data } = await api.get('/auth/me');
  return data;
}

export async function updateUserProfile(payload) {
  const { data } = await api.patch('/users/profile', payload);
  return data;
}

export async function fetchEmissionFactors(params = {}) {
  const { data } = await api.get('/carbon/factors', { params });
  return data;
}

export async function calculateCarbonFootprint(payload) {
  const { data } = await api.post('/carbon/calculate', payload);
  return data;
}

export async function fetchActivities(params = {}) {
  const { data } = await api.get('/activities', { params });
  return data;
}

export async function createActivity(payload) {
  const { data } = await api.post('/activities', payload);
  return data;
}

export async function updateActivity(id, payload) {
  const { data } = await api.patch(`/activities/${id}`, payload);
  return data;
}

export async function deleteActivity(id) {
  const { data } = await api.delete(`/activities/${id}`);
  return data;
}

export async function fetchAnalyticsSummary(params = {}) {
  const { data } = await api.get('/analytics/summary', { params });
  return data;
}

export async function fetchAnalyticsTrends(params = {}) {
  const { data } = await api.get('/analytics/trends', { params });
  return data;
}

export async function fetchAnalyticsCategories(params = {}) {
  const { data } = await api.get('/analytics/categories', { params });
  return data;
}

export async function runCarbonSimulation(payload) {
  const { data } = await api.post('/simulator/calculate', payload);
  return data;
}

export async function saveSimulationScenario(payload) {
  const { data } = await api.post('/simulator/scenarios', payload);
  return data;
}

export async function fetchSimulationScenarios() {
  const { data } = await api.get('/simulator/scenarios');
  return data;
}

export async function deleteSimulationScenario(id) {
  const { data } = await api.delete(`/simulator/scenarios/${id}`);
  return data;
}

export async function fetchAiRecommendations() {
  const { data } = await api.post('/ai/recommendations');
  return data;
}

export async function fetchAiChats() {
  const { data } = await api.get('/ai/chats');
  return data;
}

export async function createAiChat(payload = {}) {
  const { data } = await api.post('/ai/chats', payload);
  return data;
}

export async function fetchAiChat(id) {
  const { data } = await api.get(`/ai/chats/${id}`);
  return data;
}

export async function renameAiChat(id, payload) {
  const { data } = await api.patch(`/ai/chats/${id}`, payload);
  return data;
}

export async function deleteAiChat(id) {
  const { data } = await api.delete(`/ai/chats/${id}`);
  return data;
}

export async function sendAiChatMessage(payload) {
  const { data } = await api.post('/ai/chat', payload);
  return data;
}

export async function fetchGoals() {
  const { data } = await api.get('/goals');
  return data;
}

export async function createGoal(payload) {
  const { data } = await api.post('/goals', payload);
  return data;
}

export async function updateGoal(id, payload) {
  const { data } = await api.patch(`/goals/${id}`, payload);
  return data;
}

export async function deleteGoal(id) {
  const { data } = await api.delete(`/goals/${id}`);
  return data;
}

export async function fetchChallenges() {
  const { data } = await api.get('/challenges');
  return data;
}

export async function createCustomChallenge(payload) {
  const { data } = await api.post('/challenges', payload);
  return data;
}

export async function joinChallenge(id) {
  const { data } = await api.post(`/challenges/${id}/join`);
  return data;
}

export async function logChallengeProgress(id, payload = { increment: 1 }) {
  const { data } = await api.post(`/challenges/${id}/progress`, payload);
  return data;
}

export default api;
