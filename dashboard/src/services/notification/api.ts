import { http } from '../../lib/http';
import { NotificationsResponse } from './types';
import { adaptNotificationsResponse } from './adapters';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Only Notification Service records (UUID ids) can be marked read server-side; live socket events cannot. */
export function isPersistedNotificationId(id: string | undefined | null): id is string {
  return typeof id === 'string' && UUID_RE.test(id);
}

export const notificationApi = {
  getNotifications: async (): Promise<NotificationsResponse> => {
    const raw = await http.get<any>('/api/v1/notifications');
    return adaptNotificationsResponse(raw);
  },

  markRead: async (notificationId: string): Promise<void> => {
    if (!isPersistedNotificationId(notificationId)) return;
    await http.post(`/api/v1/notifications/${notificationId}/read`);
  },

  markAllRead: async (): Promise<number> => {
    const raw = await http.post<{ marked_count?: number }>('/api/v1/notifications/read-all');
    return Number(raw?.marked_count) || 0;
  },
};
