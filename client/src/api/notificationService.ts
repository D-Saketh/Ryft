import api from './client';

export interface Notification {
  id: string;
  userId: string;
  type: 'review_started' | 'review_complete' | 'verdict_received' | 'new_submission';
  title: string;
  message: string;
  read: boolean;
  linkUrl: string | null;
  metadata: Record<string, string | number | null>;
  createdAt: string | null;
}

export async function getNotifications(limit = 20): Promise<Notification[]> {
  const { data } = await api.get('/api/notifications', { params: { limit } });
  return data.notifications;
}

export async function getUnreadCount(): Promise<number> {
  const { data } = await api.get('/api/notifications/unread-count');
  return data.count;
}

export async function markAsRead(id: string): Promise<void> {
  await api.patch(`/api/notifications/${id}/read`);
}

export async function markAllAsRead(): Promise<void> {
  await api.patch('/api/notifications/read-all');
}

export async function deleteAllNotifications(): Promise<void> {
  await api.delete('/api/notifications');
}
