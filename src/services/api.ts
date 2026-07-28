import axios from 'axios';
import { useAuthStore } from '../store/authStore';

export const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:4000';

const api = axios.create({ baseURL: `${API_BASE_URL}/api/v1` });

// Attach the stored backend JWT to every request
api.interceptors.request.use((config) => {
  const token = useAuthStore.getState().token;
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// The backend wraps every payload as { statusCode, data, message, success }.
// Unwrap res.data down to that inner `data` so callers can do r.data.user, r.data.venues, etc.
api.interceptors.response.use(
  (res) => {
    res.data = res.data?.data;
    return res;
  },
  (err) => {
    const message = err.response?.data?.message ?? err.message ?? 'Network error';
    return Promise.reject(new Error(message));
  }
);

export default api;
