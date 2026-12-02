import { request } from "../../lib/http";
import type { NotificationsResponse } from "./types";
import { adaptNotificationsResponse } from "./adapters";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const notificationApi = {
  async getNotifications(): Promise<NotificationsResponse> {
    try {
      const raw = await request<any>("/api/v1/notifications");
      return adaptNotificationsResponse(raw);
    } catch {
      return { items: [] };
    }
  },

  /** Marks one Notification Service record read. Ids that are not server records are ignored. */
  async markRead(notificationId: string): Promise<void> {
    if (!UUID_RE.test(notificationId)) return;
    await request(`/api/v1/notifications/${notificationId}/read`, { method: "POST" });
  },

  async markAllRead(): Promise<number> {
    const raw = await request<{ marked_count?: number }>("/api/v1/notifications/read-all", { method: "POST" });
    return Number(raw?.marked_count) || 0;
  },
};
