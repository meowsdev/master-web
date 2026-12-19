'use client';

import { Notification03Icon } from '@hugeicons/core-free-icons';
import { useNotificationUnread } from '@/hooks/useNotifications';
import { RailIconButton, RailUnreadBadge } from '../RailIconButton';
import { useT } from '@/lib/i18n';

/**
 * The bell on the rail (owner, 2026-12-10): like every other rail icon, it swaps the middle list for the
 * notification list (NotificationsSidebar). The corner count is what is still unread.
 */
export function NotificationBell({ isActive, onClick }: { isActive: boolean; onClick: () => void }) {
  const t = useT();
  const unreadCount = useNotificationUnread();
  return (
    <RailIconButton
      icon={Notification03Icon}
      label={t('Notifications')}
      isActive={isActive}
      onClick={onClick}
      badge={<RailUnreadBadge count={unreadCount} />}
    />
  );
}
