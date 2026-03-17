import { create } from 'zustand';
import { User, Team } from '../types';
import { employeeService } from '../api/employeeService';

const CACHE_TTL = 5 * 60 * 1000; // 5 minutes

interface EmployeeState {
  members: User[];
  team: Team | null;
  isLoading: boolean;
  lastFetched: number;
  fetchTeam: (teamId: string) => Promise<void>;
  invalidate: () => void;
}

export const useEmployeeStore = create<EmployeeState>((set, get) => ({
  members: [],
  team: null,
  isLoading: false,
  lastFetched: 0,
  fetchTeam: async (teamId) => {
    const state = get();
    if (state.members.length > 0 && Date.now() - state.lastFetched < CACHE_TTL) return;
    set({ isLoading: true });
    try {
      const { team, members } = await employeeService.getTeam(teamId);
      set({ team, members, isLoading: false, lastFetched: Date.now() });
    } catch {
      set({ isLoading: false });
    }
  },
  invalidate: () => set({ lastFetched: 0 }),
}));
