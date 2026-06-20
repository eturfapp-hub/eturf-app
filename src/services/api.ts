import axios from 'axios';
import { firebaseAuth } from './firebase';

// Change to your Railway URL in production
export const API_BASE_URL = __DEV__
  ? 'http://localhost:4000'
  : 'https://your-railway-app.up.railway.app';

const api = axios.create({ baseURL: `${API_BASE_URL}/api/v1` });

// Attach fresh Firebase ID token to every request
api.interceptors.request.use(async (config) => {
  const user = firebaseAuth.currentUser;
  if (user) {
    const token = await user.getIdToken();
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Unwrap { data } and surface error messages
api.interceptors.response.use(
  (res) => res,
  (err) => {
    const message = err.response?.data?.error ?? err.message ?? 'Network error';
    return Promise.reject(new Error(message));
  }
);

export default api;
