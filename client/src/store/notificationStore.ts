import { create } from 'zustand';
import {
  type Notification,
  getNotifications as fetchNotificationsApi,
  getUnreadCount as fetchUnreadCountApi,
  markAsRead as markAsReadApi,
  markAllAsRead as markAllAsReadApi,
  deleteAllNotifications as deleteAllApi,
} from '@/api/notificationService';

interface NotificationState {
  notifications: Notification[];
  unreadCount: number;
  loading: boolean;
  isOpen: boolean;
  toast: Notification | null;
  fetchNotifications: () => Promise<void>;
  fetchUnreadCount: () => Promise<void>;
  markAsRead: (id: string) => Promise<void>;
  markAllAsRead: () => Promise<void>;
  clearAll: () => Promise<void>;
  setOpen: (open: boolean) => void;
  dismissToast: () => void;
  startPolling: () => () => void;
}

export const useNotificationStore = create<NotificationState>((set, get) => ({
  notifications: [],
  unreadCount: 0,
  loading: false,
  isOpen: false,
  toast: null,

  fetchNotifications: async () => {
    set({ loading: true });
    try {
      const notifications = await fetchNotificationsApi();
      set({ notifications, loading: false });
    } catch {
      set({ loading: false });
    }
  },

  fetchUnreadCount: async () => {
    try {
      const prevCount = get().unreadCount;
      const unreadCount = await fetchUnreadCountApi();
      set({ unreadCount });

      // New notification arrived — fetch latest and show toast
      if (unreadCount > prevCount && prevCount !== -1) {
        const notifications = await fetchNotificationsApi(5);
        const latest = notifications.find((n) => !n.read);
        if (latest) {
          set({ notifications, toast: latest });
          // Auto-dismiss after 5 seconds
          setTimeout(() => {
            // Only dismiss if it's still the same toast
            if (get().toast?.id === latest.id) {
              set({ toast: null });
            }
          }, 5000);
        }
      }
    } catch {
      // silent
    }
  },

  markAsRead: async (id: string) => {
    try {
      await markAsReadApi(id);
      set((state) => ({
        notifications: state.notifications.map((n) =>
          n.id === id ? { ...n, read: true } : n
        ),
        unreadCount: Math.max(0, state.unreadCount - 1),
      }));
    } catch {
      // silent
    }
  },

  markAllAsRead: async () => {
    try {
      await markAllAsReadApi();
      set((state) => ({
        notifications: state.notifications.map((n) => ({ ...n, read: true })),
        unreadCount: 0,
      }));
    } catch {
      // silent
    }
  },

  clearAll: async () => {
    try {
      await deleteAllApi();
      set({ notifications: [], unreadCount: 0 });
    } catch {
      // silent
    }
  },

  setOpen: (open: boolean) => {
    set({ isOpen: open });
    if (open) {
      get().fetchNotifications();
    }
  },

  dismissToast: () => set({ toast: null }),

  startPolling: () => {
    // Use -1 as sentinel so first fetch doesn't trigger a toast
    set({ unreadCount: -1 });
    get().fetchUnreadCount();
    const interval = setInterval(() => {
      get().fetchUnreadCount();
    }, 30000);
    return () => clearInterval(interval);
  },
}));
