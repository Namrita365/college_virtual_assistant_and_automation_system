import axios from 'axios';

let envUrl = import.meta.env.VITE_API_URL;
if (envUrl) {
    if (!envUrl.endsWith('/')) envUrl += '/';
    if (!envUrl.endsWith('api/')) envUrl += 'api/';
}
const API_BASE_URL = envUrl || `http://${window.location.hostname}:8000/api/`;

const api = axios.create({
    baseURL: API_BASE_URL,
    headers: {
        'Content-Type': 'application/json',
    },
});

// Request Interceptor: Attach Token
api.interceptors.request.use((config) => {
    const token = localStorage.getItem('access_token');
    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
}, (error) => {
    return Promise.reject(error);
});

// Response Interceptor: Handle Token Expiry & Refresh
api.interceptors.response.use(
    (response) => response,
    async (error) => {
        const originalRequest = error.config;
        // A 401 from login means wrong credentials, not an expired session
        const isLogin = originalRequest?.url === 'auth/login/';
        if (error.response?.status === 401 && !isLogin && !originalRequest._retry) {
            originalRequest._retry = true;
            try {
                const refresh_token = localStorage.getItem('refresh_token');
                const response = await axios.post(`${API_BASE_URL}auth/refresh/`, { refresh: refresh_token });
                const { access } = response.data;
                localStorage.setItem('access_token', access);
                originalRequest.headers.Authorization = `Bearer ${access}`;
                return api(originalRequest);
            } catch (err) {
                // Refresh failed, logout
                localStorage.removeItem('access_token');
                localStorage.removeItem('refresh_token');
                localStorage.removeItem('user');
                window.location.href = '/login';
            }
        }
        return Promise.reject(error);
    }
);

export default api;
