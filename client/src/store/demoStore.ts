import { create } from 'zustand';

interface DemoState {
  isDemoMode: boolean;
  toggleDemo: () => void;
}

const STORAGE_KEY = 'demo-mode';

export const useDemoStore = create<DemoState>((set) => ({
  isDemoMode: sessionStorage.getItem(STORAGE_KEY) === 'true',
  toggleDemo: () =>
    set((state) => {
      const next = !state.isDemoMode;
      sessionStorage.setItem(STORAGE_KEY, String(next));
      return { isDemoMode: next };
    }),
}));
