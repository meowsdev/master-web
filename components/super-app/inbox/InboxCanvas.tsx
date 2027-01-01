'use client';

import { useInboxThreads } from '@/hooks/useInbox';
import { othersideOf } from '@/types/inbox.types';
import { DirectChatWindow } from './DirectChatWindow';
import { useT } from '@/lib/i18n';

/**
 * The Inbox's half of the canvas: the thread picked in the list, or the line that says to pick one.
 *
 * The thread's own row is where its title comes from — the list is already loaded and cached, so
 * opening a thread costs one request for its messages and nothing else.
 */
export function InboxCanvas({
  conversationId,
  viewerId,
  isStaff,
  onBack,
}: {
  conversationId: string | null;
  viewerId: string | undefined;
  /** Staff monitor: they read every thread and write in none. */
  isStaff: boolean;
  onBack: () => void;
}) {
  const t = useT();
  const { threads } = useInboxThreads(true);
  const thread = threads.find((item) => item.id === conversationId);

  if (!conversationId || !thread) {
    return (
      <div className="flex flex-1 items-center justify-center bg-surface px-[24px] text-center">
        <p className="max-w-[320px] text-[13px] leading-relaxed text-muted">
          {isStaff
            ? t('Pick a conversation to read it.')
            : t('Pick a conversation. Partners are on the services list.')}
        </p>
      </div>
    );
  }

  const client = thread.clientUser?.name?.trim() || t('Client');
  const partner = thread.partnerUser?.name?.trim() || t('Partner');
  const other = othersideOf(thread, viewerId);

  return (
    <DirectChatWindow
      conversationId={thread.id}
      /* Staff are neither side, so they are told both names rather than one of them. */
      title={isStaff ? `${client} → ${partner}` : t(other.name)}
      subtitle={isStaff ? t('Monitoring') : undefined}
      photoUrl={isStaff ? thread.partnerUser?.profilePhoto : other.photoUrl}
      seed={isStaff ? thread.partnerUser?.id : other.id}
      /* Whose details the header opens: for staff the partner, whose photo the header is already showing. */
      personId={isStaff ? thread.partnerUser?.id : other.id}
      onBack={onBack}
    />
  );
}
