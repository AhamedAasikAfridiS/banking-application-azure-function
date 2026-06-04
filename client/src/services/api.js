import axios from 'axios';

const API_BASE_URL = '/api';

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Auth API
export const authAPI = {
  register: (data) => apiClient.post('/auth/register', data),
  login: (data) => apiClient.post('/auth/login', data),
  logout: () => apiClient.post('/auth/logout'),
};

// User API
export const userAPI = {
  getProfile: () => apiClient.get('/user/profile'),
  updateProfile: (data) => apiClient.put('/user/profile', data),
};

// KYC API
export const kycAPI = {
  uploadDocument: (file) => {
    const formData = new FormData();
    formData.append('document', file);
    return apiClient.post('/user/kyc/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },
  getMyRecords: () => apiClient.get('/user/kyc'),
  getRecord: (id) => apiClient.get(`/user/kyc/${id}`),
  deleteRecord: (id) => apiClient.delete(`/user/kyc/${id}`),
  getAllRecords: (limit = 50, offset = 0) =>
    apiClient.get('/user/kyc-admin/all', { params: { limit, offset } }),
};

// Health check
export const healthCheck = () => apiClient.get('/health');

export default apiClient;
