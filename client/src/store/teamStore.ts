import { create } from 'zustand';
import { Team } from '../types';
import api from '../api/client';

interface TeamState {
  teams: Team[];
  activeTeamId: string | null;
  loading: boolean;
  fetchTeams: () => Promise<void>;
  setActiveTeam: (teamId: string) => void;
  clearTeams: () => void;
}

export const useTeamStore = create<TeamState>((set) => ({
  teams: [],
  activeTeamId: sessionStorage.getItem('activeTeamId'),
  loading: false,
  fetchTeams: async () => {
    set({ loading: true });
    try {
      const res = await api.get('/api/teams');
      const teams: Team[] = res.data.teams || [];
      set({ teams, loading: false });

      // If no active team set yet, default to first team
      const current = sessionStorage.getItem('activeTeamId');
      if (!current && teams.length > 0) {
        sessionStorage.setItem('activeTeamId', teams[0].id);
        set({ activeTeamId: teams[0].id });
      }
    } catch {
      set({ loading: false });
    }
  },
  setActiveTeam: (teamId: string) => {
    sessionStorage.setItem('activeTeamId', teamId);
    set({ activeTeamId: teamId });
  },
  clearTeams: () => {
    sessionStorage.removeItem('activeTeamId');
    set({ teams: [], activeTeamId: null });
  },
}));
