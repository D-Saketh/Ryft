import api from './client';
import { User, Team } from '../types';
import { mapBackendRole } from '../utils/roleMapping';

function mapMember(m: any): User {
  return {
    id: m.id,
    name: m.name || m.login,
    email: m.email || '',
    role: mapBackendRole(m.role) as any,
    avatar: m.avatarUrl || '',
    teamId: m.teamId || null,
    designation: m.designation || '',
    login: m.login,
    avatarUrl: m.avatarUrl,
    githubId: m.githubId,
  };
}

export const employeeService = {
  async getTeam(teamId: string): Promise<{ team: Team; members: User[] }> {
    const res = await api.get(`/api/teams/${teamId}`);
    return {
      team: res.data.team,
      members: (res.data.members || []).map(mapMember),
    };
  },

  async getTeamAnalytics(): Promise<any> {
    const res = await api.get('/api/analytics');
    return res.data.analytics;
  },

  async getMyAnalytics(): Promise<any> {
    const res = await api.get('/api/analytics/me');
    return res.data.analytics;
  },

  async getInternAnalytics(internId: string): Promise<any> {
    const res = await api.get(`/api/analytics/interns/${internId}`);
    return res.data.analytics;
  },

  async getSkillMatrix(): Promise<any> {
    const res = await api.get('/api/analytics/skill-matrix');
    return res.data.scores;
  },

  async getTechStacks(): Promise<any> {
    const res = await api.get('/api/analytics/tech-stacks');
    return res.data.techStacks;
  },

  async getTechStackMembers(techStack: string): Promise<any> {
    const res = await api.get(`/api/analytics/tech-stacks/${techStack}/members`);
    return res.data.members;
  },

  async getTeamSubmissions(limit = 20): Promise<any[]> {
    const res = await api.get(`/api/submissions/team?limit=${limit}`);
    return res.data.submissions || [];
  },

  async getMyTeams(): Promise<Team[]> {
    const res = await api.get('/api/teams');
    return res.data.teams || [];
  },

  async createTeam(name: string): Promise<Team> {
    const res = await api.post('/api/teams', { name });
    return res.data.team;
  },

  async updateTeam(teamId: string, data: { name?: string; description?: string }): Promise<Team> {
    const res = await api.put(`/api/teams/${teamId}`, data);
    return res.data.team;
  },

  async deleteTeam(teamId: string): Promise<void> {
    await api.delete(`/api/teams/${teamId}`);
  },
};
