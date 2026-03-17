import { create } from 'zustand';
import { Task, Submission } from '../types';
import { taskService } from '../api/taskService';

const CACHE_TTL = 5 * 60 * 1000; // 5 minutes

interface TaskState {
  tasks: Task[];
  isLoading: boolean;
  lastFetched: number;
  fetchTasks: (force?: boolean) => Promise<void>;
  invalidate: () => void;
  createTask: (data: { title: string; description: string; deadline?: string; techStacks?: string[]; attachments?: { name: string; type: string; url: string }[] }) => Promise<Task>;
  submitRepo: (taskId: string, repoUrl: string, notes?: string, media?: { name: string; type: string; url: string }[]) => Promise<Submission>;
}

export const useTaskStore = create<TaskState>((set, get) => ({
  tasks: [],
  isLoading: false,
  lastFetched: 0,
  fetchTasks: async (force?: boolean) => {
    const state = get();
    if (!force && state.tasks.length > 0 && Date.now() - state.lastFetched < CACHE_TTL) return;
    if (!force) set({ isLoading: true });
    try {
      const tasks = await taskService.getAll();
      set({ tasks, isLoading: false, lastFetched: Date.now() });
    } catch {
      set({ isLoading: false });
    }
  },
  invalidate: () => set({ lastFetched: 0 }),
  createTask: async (data) => {
    set({ isLoading: true });
    const task = await taskService.create(data);
    set((state) => ({ tasks: [task, ...state.tasks], isLoading: false, lastFetched: Date.now() }));
    return task;
  },
  submitRepo: async (taskId, repoUrl, notes?, media?) => {
    const submission = await taskService.submitRepo(taskId, repoUrl, notes, media);
    set({ lastFetched: 0 }); // invalidate cache after submission
    return submission;
  },
}));
