
import axios from 'axios';

export const BACKEND_URL =
  process.env.NEXT_PUBLIC_BACKEND_URL ||
  'https://secure-share-mgr.onrender.com';

export const api = axios.create({
  baseURL: BACKEND_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add JWT token to requests
api.interceptors.request.use((config) => {
  if (typeof window !== 'undefined') {
    const token = localStorage.getItem('token');

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  }

  return config;
});
