'use client';

import { useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { getChatSocket } from '@/lib/socket';
import { setTabTitleCount } from '@/lib/tab-title';
import { useOpenChatStore } from '@/store/useOpenChatStore';
import { useOrderActivityStore } from '@/store/useOrderActivityStore';
import { useStaffPermissions } from './useStaffPermissions';
import { useAuthStore } from '@/store/useAuthStore';
import { ChatNotification } from '@/types/chat.types';
import { SupportNotification } from '@/types/support-chat.types';
import { chatUnreadKey, useChatUnread } from './useChatUnread';
import { supportUnreadKey, useMySupportThread, useSupportUnreadForStaff } from './useSupportChat';
import { notificationsKey, notificationsUnreadKey } from './useNotifications';
import { AppNotification } from '@/types/notification.types';
import { roleLabelsFor } from '@/lib/role-labels';
import { translate } from '@/lib/i18n';

interface ChatNotificationsProps {
  userId?: string | null;
  /** The app's sound (it already respects the Sound Notifications setting). */
  playSound: (type: 'receive') => void;
}

const ROLE_LABEL = roleLabelsFor('CLIENT', 'PARTNER', 'SPECIALIST', 'ADMIN', 'MANAGER', 'COUNSELOR', 'SUPPORT');

const isWatching = () => typeof document !== 'undefined' && document.visibilityState === 'visible' && document.hasFocus();

/** The browser's own notification (Windows / Android), only while this tab is not in front. */
function showSystemNotification(title: string, body: string, tag: string) {
  if (typeof Notification === 'undefined' || Notification.permission !== 'granted' || isWatching()) return;
  try {
    const notification = new Notification(title, { body, tag, icon: '/favicon.ico' });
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
const MEMBER_ROLES = ['PARTNER', 'SPECIALIST', 'CLIENT'];

export function useChatNotifications({ userId, playSound }: ChatNotificationsProps) {
  const queryClient = useQueryClient();
  const { total } = useChatUnread();
  // Support chat (staff ⇄ partner, specialist or client) is a separate chat: its own alerts and counts.
  const role = useAuthStore((state) => state.activeRole ?? state.user?.role ?? null);
  const isSupportStaff = useStaffPermissions().canChatWithMembers;
  const isSupportMember = Boolean(role && MEMBER_ROLES.includes(role));
  const { data: staffSupport } = useSupportUnreadForStaff(userId ?? undefined, Boolean(userId) && isSupportStaff);
  const { data: mySupport } = useMySupportThread(userId ?? '', Boolean(userId) && isSupportMember);
  const supportTotal = isSupportStaff ? (staffSupport?.total ?? 0) : isSupportMember ? (mySupport?.unreadCount ?? 0) : 0;

  useEffect(() => {
    if (!userId) return;
    const socket = getChatSocket();
    if (!socket) return;

    const refreshUnread = () => void queryClient.invalidateQueries({ queryKey: chatUnreadKey(userId) });
    const handleNotification = (alert: ChatNotification) => {
      refreshUnread();
      // The order goes to the top of the lists at once.
      if (alert.orderId) useOrderActivityStore.getState().bump(alert.orderId, new Date(alert.createdAt).toISOString());
      if (alert.orderId) void queryClient.invalidateQueries({ queryKey: ['order-chat-messages', userId, alert.orderId] });
      // The chat is open and in front: it marks the message read itself; no alert.
      if (alert.orderId && useOpenChatStore.getState().orderId === alert.orderId && isWatching()) return;

      const who = [alert.senderName, alert.senderRole ? translate(ROLE_LABEL[alert.senderRole]) : null].filter(Boolean).join(' · ');
      const where = [alert.orderRef ? `#${alert.orderRef}` : null, alert.serviceName].filter(Boolean).join(' · ');
      const title = `💬 ${who || translate('New message')}`;
      playSound('receive');
      toast(title, { description: where ? `${where}: ${alert.preview}` : alert.preview, duration: 8000 });
      showSystemNotification(where ? `${title} (${where})` : title, alert.preview, alert.orderId ?? alert.conversationId);
    };

    const refreshSupport = () => {
      void queryClient.invalidateQueries({ queryKey: supportUnreadKey(userId) });
      void queryClient.invalidateQueries({ queryKey: ['support-mine', userId] });
      void queryClient.invalidateQueries({ queryKey: ['support-directory', userId] });
    };
    const handleSupportNotification = (alert: SupportNotification) => {
      refreshSupport();
      void queryClient.invalidateQueries({ queryKey: ['support-messages', userId, alert.threadId] });
      // That support chat is open and in front: it marks the message read itself; no alert.
      if (useOpenChatStore.getState().supportThreadId === alert.threadId && isWatching()) return;

      // Staff see who wrote and from which list; members only ever see "Support".
      const who = alert.fromSupport ? translate('Support') : [alert.memberName, alert.memberRole ? translate(ROLE_LABEL[alert.memberRole]) : null].filter(Boolean).join(' · ') || translate('New message');
      const title = `💬 ${who}`;
      const description = alert.fromSupport ? alert.preview : `${translate('Support chat')}: ${alert.preview}`;
      playSound('receive');
      toast(title, { description, duration: 8000 });
      showSystemNotification(title, description, `support-${alert.threadId}`);
    };
    const refreshAll = () => {
      refreshUnread();
      refreshSupport();
      void queryClient.invalidateQueries({ queryKey: notificationsUnreadKey(userId) });
      // The chat on screen is read again too: its own clock is only a slow fallback (useOrderChat,
      // useSupportChat), so a message that arrived while the connection was down must come in now.
      const { orderId, supportThreadId } = useOpenChatStore.getState();
      if (orderId) void queryClient.invalidateQueries({ queryKey: ['order-chat-messages', userId, orderId] });
      if (supportThreadId) void queryClient.invalidateQueries({ queryKey: ['support-messages', userId, supportThreadId] });
    };
    // An admin paid or rejected this partner's withdrawal (the words came as a Support message): their lists refresh.
    const refreshWithdrawals = () => {
      void queryClient.invalidateQueries({ queryKey: ['partner-withdrawals', userId] });
      void queryClient.invalidateQueries({ queryKey: ['partner-earnings', userId] });
      void queryClient.invalidateQueries({ queryKey: ['partner-wallet', userId] });
    };

    // The bell (owner, 2026-12-10): news the platform sends this person, kept with its own read mark. The list and
    // the count refresh, and a popup tells them at once.
    const handleAppNotification = (item: AppNotification) => {
      void queryClient.invalidateQueries({ queryKey: notificationsKey(userId) });
      void queryClient.invalidateQueries({ queryKey: notificationsUnreadKey(userId) });
      playSound('receive');
      toast(`🔔 ${item.title}`, { description: item.body ?? undefined, duration: 8000 });
      showSystemNotification(item.title, item.body ?? '', `notification-${item.id}`);
    };

    socket.on('chatNotification', handleNotification);
    socket.on('notification', handleAppNotification);
    socket.on('chatRead', refreshUnread);
    socket.on('supportNotification', handleSupportNotification);
    socket.on('supportRead', refreshSupport);
    socket.on('supportUpdated', refreshSupport);
    socket.on('withdrawalUpdated', refreshWithdrawals);
    // Messages sent while the connection was down are counted as soon as it is back.
    socket.on('connect', refreshAll);
    return () => {
      socket.off('chatNotification', handleNotification);
      socket.off('notification', handleAppNotification);
      socket.off('chatRead', refreshUnread);
      socket.off('supportNotification', handleSupportNotification);
      socket.off('supportRead', refreshSupport);
      socket.off('supportUpdated', refreshSupport);
      socket.off('withdrawalUpdated', refreshWithdrawals);
      socket.off('connect', refreshAll);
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

  useEffect(() => {
    setTabTitleCount('support', userId ? supportTotal : 0);
  }, [userId, supportTotal]);
}
