import { create } from 'zustand';
import { User } from '../types';
import { mapBackendRole } from '../utils/roleMapping';
import api from '../api/client';

interface AuthState {
  currentUser: User | null;
  isAuthenticated: boolean;
  loading: boolean;
  checkAuth: () => Promise<void>;
  login: (token: string) => Promise<void>;
  logout: () => void;
}

function mapBackendUser(backendUser: any): User {
  return {
    id: backendUser.id,
    name: backendUser.name || backendUser.login,
    email: backendUser.email || '',
    role: mapBackendRole(backendUser.role) as any,
    avatar: backendUser.avatarUrl || '',
    teamId: backendUser.teamId || null,
    designation: backendUser.designation || '',
    joinedAt: backendUser.createdAt?._seconds
      ? new Date(backendUser.createdAt._seconds * 1000).toISOString()
      : undefined,
    githubId: backendUser.githubId,
    login: backendUser.login,
    avatarUrl: backendUser.avatarUrl,
  };
}

// Restore cached user from sessionStorage so the layout renders instantly on refresh
function getCachedUser(): User | null {
  try {
    const raw = sessionStorage.getItem('cachedUser');
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

const cachedUser = sessionStorage.getItem('token') ? getCachedUser() : null;

export const useAuthStore = create<AuthState>((set) => ({
  currentUser: cachedUser,
  isAuthenticated: cachedUser != null,
  loading: cachedUser == null && sessionStorage.getItem('token') != null,
  checkAuth: async () => {
    const token = sessionStorage.getItem('token');
    if (!token) {
      set({ currentUser: null, isAuthenticated: false, loading: false });
      return;
    }
    try {
      const res = await api.get('/auth/me');
      const user = mapBackendUser(res.data.user);
      sessionStorage.setItem('cachedUser', JSON.stringify(user));
      set({ currentUser: user, isAuthenticated: true, loading: false });
    } catch {
      sessionStorage.removeItem('token');
      sessionStorage.removeItem('cachedUser');
      set({ currentUser: null, isAuthenticated: false, loading: false });
    }
  },
  login: async (token: string) => {
    sessionStorage.setItem('token', token);
    try {
      const res = await api.get('/auth/me');
      const user = mapBackendUser(res.data.user);
      sessionStorage.setItem('cachedUser', JSON.stringify(user));
      set({ currentUser: user, isAuthenticated: true, loading: false });
    } catch {
      sessionStorage.removeItem('token');
      sessionStorage.removeItem('cachedUser');
      set({ currentUser: null, isAuthenticated: false, loading: false });
    }
  },
  logout: () => {
    sessionStorage.removeItem('token');
    sessionStorage.removeItem('cachedUser');
    sessionStorage.removeItem('activeTeamId');
    set({ currentUser: null, isAuthenticated: false, loading: false });
  },
}));
