import axios from 'axios';

export const TOKEN_KEY = 'pairbench_token';
export const getToken = () => localStorage.getItem(TOKEN_KEY);

const api = axios.create({
    baseURL: import.meta.env.VITE_API_URL || 'http://localhost:3000',
});

// Read the token on every request so login/logout take effect immediately.
api.interceptors.request.use((config) => {
    const token = getToken();
    if (token) config.headers.Authorization = `Bearer ${token}`;
    return config;
});

// Expired / revoked session: clear it and send the user to sign in.
api.interceptors.response.use(
    (res) => res,
    (err) => {
        const url = err.config?.url || '';
        if (err.response?.status === 401 && !url.includes('/users/login') && !url.includes('/users/register')) {
            localStorage.removeItem(TOKEN_KEY);
            if (!location.pathname.startsWith('/login')) location.assign('/login');
        }
        return Promise.reject(err);
    }
);

export const errorMessage = (err, fallback = 'Something went wrong. Try again.') =>
    err?.response?.data?.error || (err?.code === 'ERR_NETWORK' ? 'Cannot reach the server.' : fallback);

export default api;
