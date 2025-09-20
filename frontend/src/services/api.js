import axios from 'axios';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:8000';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor for auth
api.interceptors.request.use(
  (config) => {
    // Add auth token if available
    const token = localStorage.getItem('auth_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor for error handling
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Handle unauthorized access
      localStorage.removeItem('auth_token');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// Document APIs
export const documentAPI = {
  upload: async (files, userId = 'default_user') => {
    const formData = new FormData();
    files.forEach((file) => formData.append('files', file));
    formData.append('user_id', userId);
    
    return api.post('/api/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },

  getAnalysis: async (analysisId) => {
    return api.get(`/api/analysis/${analysisId}`);
  },

  generateReport: async (analysisId, userId = 'default_user') => {
    return api.post('/api/generate-report', { analysis_id: analysisId, user_id: userId });
  },
};

// Usage APIs
export const usageAPI = {
  getStats: async (userId = 'default_user') => {
    return api.get(`/api/usage/${userId}`);
  },
};

// Monitor APIs
export const monitorAPI = {
  start: async (sourceUrl) => {
    return api.post('/api/monitor/start', { source_url: sourceUrl });
  },

  stop: async () => {
    return api.post('/api/monitor/stop');
  },

  getUpdates: async () => {
    return api.get('/api/monitor/updates');
  },
};

// Health check
export const healthCheck = async () => {
  return api.get('/health');
};

export default api;