import axios from 'axios';

const apiClient = axios.create({
  baseURL: 'http://localhost:3000/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});



export const login = async (username, password) => {
  const response = await apiClient.post('/login', { username, password });
  return response.data;
};

export const checkAuth = async () => {
  const response = await apiClient.get('/auth/check');
  return response.data;
};

export default apiClient;