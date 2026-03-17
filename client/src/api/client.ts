import axios from 'axios';

const api = axios.create({
  baseURL: '',
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use((config) => {
  const token = sessionStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  const activeTeamId = sessionStorage.getItem('activeTeamId');
  if (activeTeamId) {
    config.headers['X-Team-Id'] = activeTeamId;
  }
  // Let axios auto-set Content-Type with correct boundary for FormData
  if (config.data instanceof FormData) {
    delete config.headers['Content-Type'];
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      sessionStorage.removeItem('token');
      window.location.href = '/login';
    } else if (error.response?.status && error.response.status >= 500) {
      showApiError('Server error. Please try again later.');
    } else if (!error.response && error.message === 'Network Error') {
      showApiError('Network error. Check your connection.');
    }
    return Promise.reject(error);
  }
);

// Lightweight global error toast
let toastTimeout: ReturnType<typeof setTimeout> | null = null;

function showApiError(message: string) {
  // Remove existing toast if any
  const existing = document.getElementById('api-error-toast');
  if (existing) existing.remove();
  if (toastTimeout) clearTimeout(toastTimeout);

  const toast = document.createElement('div');
  toast.id = 'api-error-toast';
  toast.className =
    'fixed top-4 right-4 z-[9999] max-w-sm px-4 py-3 rounded-lg border border-red-200 bg-red-50 text-red-800 shadow-lg text-sm font-medium flex items-center gap-2 animate-in fade-in slide-in-from-top-2';
  toast.innerHTML = `<svg class="h-4 w-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" stroke-width="2"/><line x1="12" y1="8" x2="12" y2="12" stroke-width="2"/><line x1="12" y1="16" x2="12.01" y2="16" stroke-width="2"/></svg><span>${message}</span>`;
  document.body.appendChild(toast);

  toastTimeout = setTimeout(() => {
    toast.remove();
    toastTimeout = null;
  }, 5000);
}

export default api;
