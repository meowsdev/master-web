'use client';

import { PersonAvatar } from '../PersonAvatar';
import { othersideOf, type InboxThread } from '@/types/inbox.types';
import { useT } from '@/lib/i18n';

const shortTime = (iso: string) =>
  new Date(iso).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });

/**
 * One thread in the Inbox list: who it is with, the last thing said, when, and what is unread.
 *
 * Who "with" means depends on the viewer — a client's threads are with partners, a partner's with
 * clients. **Staff are neither side**, so they are shown both names ("client → partner"): a monitoring
 * list that named only one of the two would be unreadable.
 */
export function InboxThreadRow({
  thread,
  viewerId,
  isStaff,
  isSelected,
  onSelect,
}: {
  thread: InboxThread;
  viewerId: string | undefined;
  isStaff: boolean;
  isSelected: boolean;
  onSelect: () => void;
}) {
  const t = useT();
  const other = othersideOf(thread, viewerId);
  const client = thread.clientUser?.name?.trim() || t('Client');
  const partner = thread.partnerUser?.name?.trim() || t('Partner');
  /* `t` on a real name is a miss and passes through, so only the "Client" / "Partner" fallback is translated. */
  const title = isStaff ? `${client} → ${partner}` : t(other.name);
  const preview = thread.lastMessage?.text?.trim();

  return (
    <button
      type="button"
      onClick={onSelect}
      className={`mb-[4px] flex w-full cursor-pointer select-none items-center gap-[14px] rounded-[16px] px-[20px] py-[12px] text-left transition-colors ${
        isSelected ? 'bg-surface' : 'hover:bg-surface/60'
      }`}
    >
      <PersonAvatar
        name={isStaff ? partner : other.name}
        photoUrl={isStaff ? thread.partnerUser?.profilePhoto : other.photoUrl}
        seed={isStaff ? thread.partnerUser?.id : other.id}
        sizeClass="size-[48px]"
        textClass="text-[18px]"
      />

      <span className="flex min-w-0 flex-1 flex-col gap-[2px]">
        <span className="flex items-center justify-between gap-[8px]">
          <span className="truncate text-[15px] font-semibold tracking-[-0.2px] text-ink">{title}</span>
          <span className="shrink-0 text-[12px] text-muted">{shortTime(thread.updatedAt)}</span>
        </span>

        <span className="flex items-center justify-between gap-[8px]">
          <span className="truncate text-[13px] leading-relaxed text-muted">
            {preview || t('No messages yet')}
          </span>
          {thread.unreadCount > 0 && (
            <span className="flex size-[20px] shrink-0 items-center justify-center rounded-full bg-primary text-[11px] font-semibold text-white">
              {thread.unreadCount > 9 ? '9+' : thread.unreadCount}
            </span>
          )}
        </span>
      </span>
    </button>
  );
}
