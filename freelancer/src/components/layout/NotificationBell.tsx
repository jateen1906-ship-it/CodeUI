import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Bell, CheckCheck } from "lucide-react";
import { Button } from "@/components/ui/Button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { notificationApi } from "@/services/notification/api";
import { formatRelativeTime } from "@/lib/format";

interface NotificationData {
  title?: string;
  message?: string;
  isRead?: boolean;
}

/**
 * Freelancer notification inbox backed by Notification Service
 * (GET /notifications, POST /notifications/{id}/read, POST /notifications/read-all).
 */
export const NotificationBell: React.FC = () => {
  // Ids marked read in this session, so the badge clears immediately instead of waiting for the next poll.
  const [locallyRead, setLocallyRead] = useState<Set<string>>(() => new Set());

  const { data, refetch } = useQuery({
    queryKey: ["notifications"],
    queryFn: () => notificationApi.getNotifications(),
    refetchInterval: 30_000,
    refetchOnWindowFocus: true,
    retry: 0,
  });

  const items = (data?.items ?? []).slice(0, 20);
  const isRead = (id: string, payload: NotificationData) => payload.isRead === true || locallyRead.has(id);
  const unreadCount = items.filter((item) => !isRead(item.id, item.data as NotificationData)).length;

  const markRead = (id: string) => {
    if (locallyRead.has(id)) return;
    setLocallyRead((prev) => new Set(prev).add(id));
    notificationApi.markRead(id).catch(() => undefined);
  };

  const markAllRead = () => {
    setLocallyRead((prev) => {
      const next = new Set(prev);
      items.forEach((item) => next.add(item.id));
      return next;
    });
    notificationApi
      .markAllRead()
      .then(() => refetch())
      .catch(() => undefined);
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          type="button"
          variant="outline"
          size="icon"
          aria-label={`Notifications (${unreadCount} unread)`}
          className="relative h-9 w-9 rounded-xl border-border bg-card text-foreground hover:bg-raised"
        >
          <Bell className="h-4 w-4" aria-hidden="true" />
          {unreadCount > 0 && (
            <span className="absolute -top-1 -right-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-primary px-1 font-mono text-[10px] font-semibold tabular-nums text-primary-foreground">
              {unreadCount > 99 ? "99+" : unreadCount}
            </span>
          )}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-80 sm:w-96 rounded-2xl border-border p-3">
        <div className="mb-2 flex items-center justify-between border-b border-border pb-2.5">
          <span className="text-sm font-semibold text-foreground">Notifications</span>
          {unreadCount > 0 && (
            <button
              type="button"
              onClick={markAllRead}
              className="flex cursor-pointer items-center gap-1 text-xs font-medium text-accent hover:underline"
            >
              <CheckCheck className="h-3.5 w-3.5" aria-hidden="true" />
              Mark all read
            </button>
          )}
        </div>
        <div className="flex max-h-80 flex-col gap-1.5 overflow-y-auto">
          {items.length === 0 ? (
            <div className="py-8 text-center text-xs text-muted">No notifications yet</div>
          ) : (
            items.map((item) => {
              const payload = item.data as NotificationData;
              const read = isRead(item.id, payload);
              return (
                <button
                  type="button"
                  key={item.id}
                  onClick={() => markRead(item.id)}
                  className="w-full cursor-pointer rounded-xl bg-raised/60 p-2.5 text-left text-xs transition-colors hover:bg-raised"
                >
                  <p className="flex items-start gap-1.5 font-medium leading-snug text-foreground">
                    {!read && <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" aria-label="Unread" />}
                    <span>{payload.title || item.type}</span>
                  </p>
                  {payload.message && <p className="mt-1 leading-snug text-muted">{payload.message}</p>}
                  <p className="mt-1.5 text-right font-mono text-[11px] tabular-nums text-muted">
                    {formatRelativeTime(item.occurredAt)}
                  </p>
                </button>
              );
            })
          )}
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};
