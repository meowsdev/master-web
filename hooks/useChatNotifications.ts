'use client';

import { useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { getChatSocket } from '@/lib/socket';
import { setTabTitleCount } from '@/lib/tab-title';
import { useOpenChatStore } from '@/store/useOpenChatStore';
import { ChatNotification } from '@/types/chat.types';
import { chatUnreadKey, useChatUnread } from './useChatUnread';

interface ChatNotificationsProps {
  userId?: string | null;
  /** The app's sound (it already respects the Sound Notifications setting). */
  playSound: (type: 'receive') => void;
}

const ROLE_LABEL: Record<string, string> = {
  CUSTOMER: 'Customer',
  PROVIDER: 'Provider',
  TECHNICIAN: 'Technician',
  ADMIN: 'Admin',
  MANAGER: 'Manager',
  COUNSELOR: 'Counselor',
  SUPPORT: 'Support',
};

const isWatching = () => typeof document !== 'undefined' && document.visibilityState === 'visible' && document.hasFocus();

/** The browser's own notification (Windows / Android), only while this tab is not in front. */
function showSystemNotification(alert: ChatNotification, title: string) {
  if (typeof Notification === 'undefined' || Notification.permission !== 'granted' || isWatching()) return;
  try {
    const notification = new Notification(title, { body: alert.preview, tag: alert.orderId ?? alert.conversationId, icon: '/favicon.ico' });
    notification.onclick = () => {
      window.focus();
      notification.close();
    };
  } catch {
    // Some mobile browsers allow notifications only from a service worker: the toast and sound still came.
  }
}

/*
 * Every new chat message reaches every member at once, for every role (the owner's rule). The backend sends
 * `chatNotification` to each member's own socket room (never the sender's). Here: the chat and the unread badges
 * refresh, and unless that very chat is open and in front, a sound, a toast and (tab in the background) the
 * browser's notification. The tab title counts unread messages. Asked once, on the first click anywhere, for
 * permission to show browser notifications.
 */
export function useChatNotifications({ userId, playSound }: ChatNotificationsProps) {
  const queryClient = useQueryClient();
  const { total } = useChatUnread();

  useEffect(() => {
    if (!userId) return;
    const socket = getChatSocket();
    if (!socket) return;

    const refreshUnread = () => void queryClient.invalidateQueries({ queryKey: chatUnreadKey(userId) });
    const handleNotification = (alert: ChatNotification) => {
      refreshUnread();
      if (alert.orderId) void queryClient.invalidateQueries({ queryKey: ['order-chat-messages', userId, alert.orderId] });
      // The chat is open and in front: it marks the message read itself; no alert.
      if (alert.orderId && useOpenChatStore.getState().orderId === alert.orderId && isWatching()) return;

      const who = [alert.senderName, alert.senderRole ? ROLE_LABEL[alert.senderRole] : null].filter(Boolean).join(' · ');
      const where = [alert.orderRef ? `#${alert.orderRef}` : null, alert.serviceName].filter(Boolean).join(' · ');
      const title = `💬 ${who || 'নতুন মেসেজ'}`;
      playSound('receive');
      toast(title, { description: where ? `${where}: ${alert.preview}` : alert.preview, duration: 8000 });
      showSystemNotification(alert, where ? `${title} (${where})` : title);
    };

    socket.on('chatNotification', handleNotification);
    socket.on('chatRead', refreshUnread);
    // Messages sent while the connection was down are counted as soon as it is back.
    socket.on('connect', refreshUnread);
    return () => {
      socket.off('chatNotification', handleNotification);
      socket.off('chatRead', refreshUnread);
      socket.off('connect', refreshUnread);
    };
  }, [userId, queryClient, playSound]);

  // Browsers allow the permission question only after the person does something: ask on their first click.
  useEffect(() => {
    if (!userId || typeof Notification === 'undefined' || Notification.permission !== 'default') return;
    const ask = () => void Notification.requestPermission().catch(() => undefined);
    window.addEventListener('pointerdown', ask, { once: true });
    return () => window.removeEventListener('pointerdown', ask);
  }, [userId]);

  useEffect(() => {
    setTabTitleCount('chat', userId ? total : 0);
  }, [userId, total]);
}
