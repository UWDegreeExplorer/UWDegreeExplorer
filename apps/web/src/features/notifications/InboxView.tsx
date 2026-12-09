import {
  useListNotifications,
  useMarkAllNotificationsRead,
  getGetUnreadNotificationCountQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { ListPanel } from "@/components/list/ListPanel";
import { EmptyState } from "@/components/list/EmptyState";
import { NotificationItem } from "./NotificationItem";

/** The notification inbox. */
export function InboxView({
  onSelect,
  onSelectConversation,
  search,
  onSearchChange,
}: {
  onSelect: (id: number, commentId?: number) => void;
  onSelectConversation?: (id: string) => void;
  search: string;
  onSearchChange: (val: string) => void;
}) {
  const queryClient = useQueryClient();
  const { data: notifications, isLoading, isFetching, refetch } = useListNotifications();

  const { mutate: markAllRead } = useMarkAllNotificationsRead({
    mutation: {
      onSuccess: () => {
        refetch();
        queryClient.invalidateQueries({ queryKey: getGetUnreadNotificationCountQueryKey() });
      },
    },
  });

  return (
    <ListPanel
      title="Notifications"
      headerAction={
        notifications && notifications.length > 0 && (
          <Button variant="ghost" size="sm" onClick={() => markAllRead()} className="text-xs text-muted-foreground hover:text-primary">
            Mark all read
          </Button>
        )
      }
      search={search}
      onSearchChange={onSearchChange}
      isLoading={isLoading}
      isFetching={isFetching}
      itemCount={notifications?.length ?? 0}
    >
      <ul className="divide-y divide-border">
        {Array.isArray(notifications) && notifications.map((n) => (
          <NotificationItem
            key={n.id}
            notification={n}
            onSelectPost={onSelect}
            onSelectConversation={onSelectConversation || (() => {})}
          />
        ))}
        {notifications?.length === 0 && <EmptyState message="No notifications yet" />}
      </ul>
    </ListPanel>
  );
}
