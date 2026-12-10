/** What a notification is about. A new kind can arrive from the backend without a change here. */
export type NotificationType = 'STATUS_REQUEST' | 'WITHDRAWAL' | 'ORDER' | 'INFO' | string;

/** One line of news for the signed-in person, kept with its own read mark (the bell). */
export interface AppNotification {
  id: string;
  type: NotificationType;
  title: string;
  body?: string | null;
  orderId?: string | null;
  /** When they read it; null means unread. */
  readAt?: string | null;
  createdAt: string;
  order?: { referenceCode: string } | null;
}

export interface NotificationsPage {
  items: AppNotification[];
  hasMore: boolean;
  unreadCount: number;
}
