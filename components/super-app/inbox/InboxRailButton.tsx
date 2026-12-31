'use client';

import { Mail01Icon } from '@hugeicons/core-free-icons';
import { useInboxThreads } from '@/hooks/useInbox';
import { RailIconButton, RailUnreadBadge } from '../RailIconButton';
import { useT } from '@/lib/i18n';

/**
 * The Inbox on the rail (owner, 2026-12-31): the messages a client and a partner send each other,
 * outside any order. Like every other rail icon it swaps the middle list, here for `InboxSidebar`.
 *
 * **The count is only for the two people in the threads.** Staff monitor every thread in the system, so
 * `unreadCount` — which is the viewer's own unread — would read as hundreds on their first day and mean
 * nothing; `countUnread` is false for them and the icon wears no badge.
 */
export function InboxRailButton({
  isActive,
  onClick,
  countUnread,
}: {
  isActive: boolean;
  onClick: () => void;
  /** False for staff: see above. */
  countUnread: boolean;
}) {
  const t = useT();
  const { unread } = useInboxThreads(countUnread);

  return (
    <RailIconButton
      icon={Mail01Icon}
      label={t('Inbox')}
      isActive={isActive}
      onClick={onClick}
      badge={countUnread ? <RailUnreadBadge count={unread} /> : undefined}
    />
  );
}
