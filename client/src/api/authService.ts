import api from './client';
import { User } from '../types';
import { mapBackendRole } from '../utils/roleMapping';

function mapUser(u: any): User {
  return {
    id: u.id,
    name: u.name || u.login,
    email: u.email || '',
    role: mapBackendRole(u.role) as any,
    avatar: u.avatarUrl || '',
    teamId: u.teamId || null,
    designation: u.designation || '',
    login: u.login,
    avatarUrl: u.avatarUrl,
    githubId: u.githubId,
  };
}

export const authService = {
  async getMe(): Promise<User> {
    const res = await api.get('/auth/me');
    return mapUser(res.data.user);
  },

  async getUserById(_userId: string): Promise<User | null> {
    try {
      // No direct endpoint; we use team members or analytics
      return null;
    } catch {
      return null;
    }
  },
};
