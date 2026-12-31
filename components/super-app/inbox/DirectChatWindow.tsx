'use client';

import { useMemo, useState } from 'react';
import { HugeiconsIcon } from '@hugeicons/react';
import { ArrowLeft01Icon } from '@hugeicons/core-free-icons';
import { toast } from 'sonner';
import { HEADER_BAR_HEIGHT_CLASS } from '@/components/modals/side-panel';
import { LoadingState } from '@/components/ui/BrandLoader';
import { useDirectChatMessages, useSendDirectMessage } from '@/hooks/useDirectChat';
import { useAuthStore } from '@/store/useAuthStore';
import { useOrderPanelStore } from '@/store/useOrderPanelStore';
import { Message } from '@/types/chat.types';
import { PersonAvatar } from '../PersonAvatar';
import { MessageBubble } from '../order-chat/MessageBubble';
import { OrderChatComposer } from '../order-chat/OrderChatComposer';
import { ChatHistoryScroll } from '../order-chat/ChatHistoryScroll';
import { daySeparatedNodes } from '../order-chat/DaySeparator';
import { useT } from '@/lib/i18n';

/**
 * One Inbox thread, open in the canvas: the same bubbles, day separators and message box as every other
 * chat here, against a conversation that has no order in it.
 *
 * **Everyone in the thread writes, staff included** (owner, 2026-12-31). It began read-only for the
 * office on the word "monitor"; he has since said they may answer. A staff message is not marked here:
 * `MessageBubble` already prints the sender's name and role over every message that is not the
 * reader's own, so the client sees "Rahim - Admin" and never mistakes the office for their partner.
 */
export function DirectChatWindow({
  conversationId,
  title,
  subtitle,
  photoUrl,
  seed,
  personId,
  onBack,
}: {
  conversationId: string;
  title: string;
  subtitle?: string;
  photoUrl?: string | null;
  seed?: string | null;
  /** Whose profile the name and the photo open; left out, they are not a button. */
  personId?: string | null;
  onBack?: () => void;
}) {
  const t = useT();
  const viewerId = useAuthStore((state) => state.user?.id);
  const [draft, setDraft] = useState('');
  const { data: messages = [], isLoading } = useDirectChatMessages(conversationId);
  const send = useSendDirectMessage(conversationId);

  /* The backend answers newest first; a chat reads oldest first. */
  const ordered = useMemo(() => [...messages].reverse(), [messages]);

  const submit = () => {
    const text = draft.trim();
    if (!text || send.isPending) return;
    setDraft('');
    send.mutate(text, {
      onError: () => {
        setDraft(text);
        toast.error(t('Could not send this message'));
      },
    });
  };

  const nodes = daySeparatedNodes(
    ordered,
    (message: Message) => message.createdAt,
    (message: Message) => (
      <MessageBubble key={message.id} message={message} isMine={message.senderId === viewerId} />
    ),
  );

  return (
    <div className="flex h-full min-h-0 flex-col bg-surface">
      <header className={`flex ${HEADER_BAR_HEIGHT_CLASS} shrink-0 items-center gap-[12px] border-b border-line bg-white px-[16px]`}>
        {onBack && (
          <button type="button" onClick={onBack} aria-label={t('Back')} className="cursor-pointer text-ink md:hidden">
            <HugeiconsIcon icon={ArrowLeft01Icon} size={22} />
          </button>
        )}
        {/* The photo and the name open who this is, as tapping a sender's name in the order chat does. */}
        <button
          type="button"
          onClick={personId ? () => useOrderPanelStore.getState().open(personId, 'userProfile') : undefined}
          disabled={!personId}
          aria-label={t('Profile')}
          className="flex min-w-0 flex-1 items-center gap-[12px] text-left enabled:cursor-pointer"
        >
          <PersonAvatar name={title} photoUrl={photoUrl} seed={seed} sizeClass="size-[40px]" />
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[15px] font-semibold tracking-[-0.2px] text-ink">{title}</span>
            {subtitle && <span className="block truncate text-[13px] text-muted">{subtitle}</span>}
          </span>
        </button>
      </header>

      {isLoading ? (
        <LoadingState label={t('Loading messages...')} />
      ) : (
        <ChatHistoryScroll
          firstKey={ordered[0]?.id}
          lastKey={ordered[ordered.length - 1]?.id}
          lastIsMine={ordered[ordered.length - 1]?.senderId === viewerId}
          hasOlder={false}
          isLoadingOlder={false}
          onLoadOlder={() => {}}
          className="flex min-h-0 flex-1 flex-col gap-[10px] overflow-y-auto px-[16px] py-[16px]"
        >
          {ordered.length === 0 ? (
            <p className="m-auto text-[13px] text-muted">{t('No messages yet.')}</p>
          ) : (
            nodes
          )}
        </ChatHistoryScroll>
      )}

      <OrderChatComposer
        draft={draft}
        onDraftChange={setDraft}
        onSubmit={submit}
        canSend={draft.trim().length > 0 && !send.isPending}
      />
    </div>
  );
}
