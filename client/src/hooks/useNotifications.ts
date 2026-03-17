import { useEffect } from 'react';
import { useNotificationStore } from '@/store/notificationStore';

export function useNotifications() {
  const store = useNotificationStore();

  useEffect(() => {
    const cleanup = store.startPolling();
    return cleanup;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return store;
}
