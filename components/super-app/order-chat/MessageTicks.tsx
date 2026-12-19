'use client';

import { HugeiconsIcon } from '@hugeicons/react';
import { useT } from '@/lib/i18n';
import { Tick02Icon, TickDouble02Icon } from '@hugeicons/core-free-icons';
import { ChatReadPerson } from '@/services/chat.service';
import { splitBySeen } from '@/hooks/useOrderReadState';
import { isStaffRole } from '@/lib/roles';
import { useAuthStore } from '@/store/useAuthStore';
import { useMessageSeenStore } from '@/store/useMessageSeenStore';
import { useOrderPanelStore } from '@/store/useOrderPanelStore';

/*
 * WhatsApp's ticks on my own messages (owner, 2026-12-10):
 * - one tick: it is sent and nobody has read it yet;
 * - two grey ticks: some of the chat's people have read it, not all (a group: the order's chat);
 * - two blue ticks: everyone has read it.
 *
 * Who counts is who the chat header's avatar row shows me, so a client never learns whether the office read it.
 *
 * Who sees the ticks (owner, 2026-12-11): the writer on their own messages, and the office (admin, manager,
 * counselor, support) on **every** message of the chat — so they can tell whether the partner read the client's
 * message and the other way round. Only the office may tap them for the full list on the right; the client, the
 * partner and the specialist just see the ticks on what they wrote.
 */
export function MessageTicks({ people, messageId, messageAt, senderId, senderName, orderId, isMine }: { people: ChatReadPerson[]; messageId: string; messageAt: string; senderId: string; senderName?: string | null; orderId: string; isMine: boolean }) {
  const viewerRole = useAuthStore((state) => state.activeRole ?? state.user?.role);
  const openPanel = useOrderPanelStore((state) => state.open);
  const choose = useMessageSeenStore((state) => state.choose);
  const { seen, notSeen } = splitBySeen(people, messageAt, senderId);
  const t = useT();
  const total = seen.length + notSeen.length;
  const isReadByAll = total > 0 && notSeen.length === 0;
  const isReadBySome = seen.length > 0;
  const canOpenDetails = isStaffRole(viewerRole);
  // Someone else's message: only the office sees how far it has got.
  if (!isMine && !canOpenDetails) return null;
  if (total === 0) return null;

  const label = isReadByAll ? t('Everyone has seen it') : isReadBySome ? `${seen.length}/${total} ${t('have seen it')}` : t('Sent');
  const ticks = (
    <HugeiconsIcon
      icon={isReadBySome ? TickDouble02Icon : Tick02Icon}
      size={16}
      strokeWidth={2.4}
      className={isReadByAll ? 'text-brand-blue' : 'text-muted'}
    />
  );

  if (!canOpenDetails) {
    return (
      <span title={label} aria-label={label} className="flex shrink-0 items-center">
        {ticks}
      </span>
    );
  }
  return (
    <button
      type="button"
      onClick={() => {
        choose({ orderId, messageId, messageAt, senderId, senderName: senderName ?? null });
        openPanel(orderId, 'messageSeen');
      }}
      title={`${label} · ${t('who has seen it')}`}
      aria-label={`${label}. ${t('See who has seen it')}`}
      className="flex shrink-0 cursor-pointer items-center"
    >
      {ticks}
    </button>
  );
}
