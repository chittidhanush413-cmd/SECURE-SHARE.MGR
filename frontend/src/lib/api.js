
export const BACKEND_URL =
    (process.env.NEXT_PUBLIC_API_URL ||
        'http://localhost:3001').replace(/\/$/, '');

import axios from 'axios';

const api = axios.create({
    baseURL: BACKEND_URL,

    headers: {
        'Content-Type': 'application/json'
    },

    timeout: 30000
});

// Automatically attach JWT token
api.interceptors.request.use(
    (config) => {
        if (typeof window !== 'undefined') {
            const token = localStorage.getItem(
                'secure_share_token'
            );

            if (token) {
                config.headers.Authorization = `Bearer ${token}`;
            }
        }

        return config;
    },
    (error) => Promise.reject(error)
);

export { api };
export default api;
