import { Message, MessageType } from '@/types/chat.types';
import { useImageViewerStore } from '@/store/useImageViewerStore';
import { useT } from '@/lib/i18n';
import { useOrderPanelStore } from '@/store/useOrderPanelStore';
import { formatMessageTime } from './order-labels';
import { VoiceMessagePlayer } from './VoiceMessagePlayer';
import { MessageTicks } from './MessageTicks';
import { ChatReadPerson } from '@/services/chat.service';
import { uploadedFileSrc } from '@/lib/voice-message';
import { parseCallLog } from '@/lib/call/call-log';
import { CallLogBubble } from '@/components/call/CallLogBubble';
import { useAuthStore } from '@/store/useAuthStore';
import { roleLabelsFor } from '@/lib/role-labels';

/** Only our own chat photo uploads are shown (the backend accepts no other path for a photo). */
const isChatImagePath = (path: string | null | undefined): path is string => Boolean(path && /^\/uploads\/chat-images\/[0-9a-f-]{36}\.(jpg|png|webp)$/.test(path));


/** WhatsApp gives each group member their own name colour; the same person always gets the same one. */
const NAME_COLORS = ['#1f7aec', '#d6336c', '#e8590c', '#2b8a3e', '#7048e8', '#0c8599', '#c2255c', '#5c940d'];
const nameColor = (senderId: string) => {
  let hash = 0;
  for (const char of senderId) hash = (hash * 31 + char.charCodeAt(0)) | 0;
  return NAME_COLORS[Math.abs(hash) % NAME_COLORS.length];
};

// HR is named too: an HR account can now write in an Inbox thread, and an office message with no role
// beside the name reads as the person the client is talking to.
const ROLE_LABELS = roleLabelsFor('CLIENT', 'PARTNER', 'SPECIALIST', 'ADMIN', 'MANAGER', 'SUPPORT', 'HR', 'COUNSELOR');

/** What an unread message shows: the highlight, and on the first one the "N unread" line above it. */
export interface BubbleUnread {
  isUnread: boolean;
  /** Set on the first unread message only: how many are unread. */
  firstOfCount?: number;
}

/*
 * A chat message (typed, or a voice message): mine on the right (mint), theirs on the left (white) with the sender's
 * name on top. Unread (not read yet by me): a red-gradient bar on its edge and a soft red ring, and above the first one
 * a red-gradient "N new messages" line, like WhatsApp and Messenger; it stays while the chat is open.
 */
export function MessageBubble({ message, isMine, unread, senderPhoto, readState }: {
  message: Message;
  isMine: boolean;
  unread?: BubbleUnread;
  /** The sender's picture, for the voice card (the order's people know it). */
  senderPhoto?: string | null;
  /** Who is in this order's chat and how far each has read it: my own messages show who has seen them. */
  readState?: ChatReadPerson[];
}) {
  const t = useT();
  const viewerId = useAuthStore((state) => state.user?.id);
  const unreadLine = unread?.firstOfCount ? (
    <div role="separator" className="flex shrink-0 items-center gap-[10px] py-[2px]">
      <span className="h-px flex-1 bg-brand-red/25" />
      <span className="btn-warm rounded-full px-[12px] py-[3px] text-[12px] font-semibold text-white">{unread.firstOfCount} {t('new messages')}</span>
      <span className="h-px flex-1 bg-brand-red/25" />
    </div>
  ) : null;
  // A call's history line (saved by the server when the call ended): its own WhatsApp-style card.
  const callLog = message.type === MessageType.SYSTEM ? parseCallLog(message.text) : null;
  if (callLog) {
    return (
      <>
      {unreadLine}
      <CallLogBubble
        log={callLog}
        isMine={isMine}
        isCaller={callLog.caller.userId === viewerId}
        wasIn={callLog.joined.some((person) => person.userId === viewerId)}
        scope="ORDER"
        scopeId={message.orderId ?? null}
        at={message.createdAt}
      />
      </>
    );
  }
  const senderName = message.sender?.displayName || message.sender?.name;
  const roleLabel = message.sender?.role ? ROLE_LABELS[message.sender.role] : undefined;

  const isUnread = Boolean(unread?.isUnread);

  return (
    <>
    {unreadLine}
    <div
      // In the scrolling list (a flex column): w-fit, as wide as its text or voice (up to 75%), never stretched across;
      // shrink-0, it keeps its full height.
      className={`relative w-fit max-w-[75%] shrink-0 rounded-[12px] px-[12px] py-[8px] text-ink ${isMine ? 'ml-auto bg-secondary' : 'bg-white'} ${isUnread ? 'pl-[16px] ring-1 ring-brand-red/30' : ''}`}
    >
      {isUnread && <span aria-label={t('Unread')} className="btn-warm absolute inset-y-0 left-0 w-[4px] rounded-l-[12px]" />}
      {!isMine && senderName && (
        <p className="mb-[2px] flex items-baseline gap-[6px] text-[13px] font-semibold leading-tight">
          {/* Tapping the name opens who they are on the right, like WhatsApp's contact info. */}
          <button
            type="button"
            onClick={() => useOrderPanelStore.getState().open(message.senderId, 'userProfile')}
            title={t('View profile')}
            className="cursor-pointer truncate font-semibold hover:underline"
            style={{ color: nameColor(message.senderId) }}
          >
            {senderName}
          </button>
          {roleLabel && <span className="shrink-0 text-[11px] font-medium text-muted">{t(roleLabel)}</span>}
        </p>
      )}
      {message.type === MessageType.AUDIO && message.fileUrl && (
        <VoiceMessagePlayer fileUrl={message.fileUrl} senderPhoto={senderPhoto} senderName={senderName ?? null} senderId={message.senderId} isMine={isMine} />
      )}
      {/* A photo: up to 260px wide in the chat; tap it to see it full screen here, with zoom (ImageViewer). */}
      {message.type === MessageType.IMAGE && isChatImagePath(message.fileUrl) && (
        <button type="button" onClick={() => useImageViewerStore.getState().open(uploadedFileSrc(message.fileUrl!))} title={t('View larger')} className={`block cursor-zoom-in ${message.text ? 'mb-[4px]' : ''}`}>
          {/* eslint-disable-next-line @next/next/no-img-element -- photos come from the backend's uploads folder */}
          <img src={uploadedFileSrc(message.fileUrl)} alt={t('Photo')} loading="lazy" className="max-h-[320px] w-[260px] max-w-full rounded-[8px] bg-surface object-cover" />
        </button>
      )}
      {message.text && <p className="whitespace-pre-wrap break-words text-[14px] font-medium">{message.text}</p>}
      <time className={`mt-[2px] flex items-center justify-end gap-[4px] text-[11px] font-medium ${isUnread ? 'text-brand-red' : 'text-muted'}`}>
        {isUnread && <span className="btn-warm size-[6px] rounded-full" />}
        {formatMessageTime(message.createdAt)}
        {/* WhatsApp's ticks: on my own message for everyone, and on every message for the office (MessageTicks). */}
        {message.orderId && readState && readState.length > 0 && (
          <MessageTicks
            people={readState}
            messageId={message.id}
            messageAt={message.createdAt}
            senderId={message.senderId}
            senderName={senderName ?? null}
            orderId={message.orderId}
            isMine={isMine}
          />
        )}
      </time>
    </div>
    </>
  );
}
