import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5001/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('cadence_token');
  const workspaceId = localStorage.getItem('cadence_workspace_id');

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  if (workspaceId && !config.headers['x-workspace-id']) {
    config.headers['x-workspace-id'] = workspaceId;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response.data,
  (error) => {
    const message =
      error.response?.data?.message || error.message || 'An unexpected error occurred';
    const err = new Error(message);
    err.status = error.response?.status;
    return Promise.reject(err);
  }
);

export default api;
