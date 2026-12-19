'use client';

import { HugeiconsIcon } from '@hugeicons/react';
import { Tick02Icon, TickDouble02Icon } from '@hugeicons/core-free-icons';
import { useT } from '@/lib/i18n';

/*
 * The ticks on my own support message (owner, 2026-12-12), the same as an order chat's (MessageTicks):
 * - one tick: it is sent and the other side has not read it yet;
 * - two blue ticks: the other side has read it.
 *
 * Support is 1-to-1, so there is no "some of them" step and no "who has seen it" list: a member sees whether
 * Support has read (never which staff member), and staff see whether the member has read.
 */
export function SupportMessageTicks({ messageAt, otherReadAt, isFromSupport }: { messageAt: string; otherReadAt: string | null; isFromSupport: boolean }) {
  const t = useT();
  const isRead = otherReadAt !== null && new Date(otherReadAt).getTime() >= new Date(messageAt).getTime();
  const who = isFromSupport ? t('They') : t('Support');
  const label = isRead ? `${who} saw it` : 'Sent';
  return (
    <span title={label} aria-label={label} className="flex shrink-0 items-center">
      <HugeiconsIcon
        icon={isRead ? TickDouble02Icon : Tick02Icon}
        size={16}
        strokeWidth={2.4}
        className={isRead ? 'text-brand-blue' : 'text-muted'}
      />
    </span>
  );
}
