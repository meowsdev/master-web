'use client';

import { useCall } from '@/hooks/useCall';
import { useImageViewerStore } from '@/store/useImageViewerStore';
import { ReactNode, useState } from 'react';
import { HugeiconsIcon } from '@hugeicons/react';
import { ArrowLeft01Icon, Pdf01Icon } from '@hugeicons/core-free-icons';
import { toast } from 'sonner';
import { HEADER_BAR_HEIGHT_CLASS } from '@/components/modals/side-panel';
import { useSendSupportMessage, useSupportMessages, useSupportReadState } from '@/hooks/useSupportChat';
import { useSupportLock } from '@/hooks/useSupportLock';
import { SendSupportMessageInput, SupportMessage } from '@/types/support-chat.types';
import { chatService } from '@/services/chat.service';
import { supportChatService } from '@/services/support-chat.service';
import { compressImage } from '@/lib/image-compress';
import { uploadedFileSrc, voiceFileUrl } from '@/lib/voice-message';
import type { RecordedVoice } from '@/hooks/useVoiceRecorder';
import { ComposerPlusItem, OrderChatComposer } from '../order-chat/OrderChatComposer';
import { VoiceMessagePlayer } from '../order-chat/VoiceMessagePlayer';
import { ChatHistoryScroll } from '../order-chat/ChatHistoryScroll';
import { daySeparatedNodes } from '../order-chat/DaySeparator';
import { SupportMessageTicks } from './SupportMessageTicks';

import { LoadingState } from '@/components/ui/BrandLoader';
import { parseCallLog } from '@/lib/call/call-log';
import { CallLogBubble } from '@/components/call/CallLogBubble';
import { useAuthStore } from '@/store/useAuthStore';
import { useT } from '@/lib/i18n';
interface SupportChatWindowProps {
  userId: string;
  threadId: string | null;
  title: ReactNode;
  /** Right after the title and never truncated, e.g. the verification tick beside a member's name. */
  titleMark?: ReactNode;
  subtitle?: ReactNode;
  avatar: ReactNode;
  /** true when the person looking at the window is platform staff, so "mine" means the support side. */
  isViewerSupport: boolean;
  onBack?: () => void;
  /** Staff: opens the person's details panel when their name or picture is pressed. */
  onOpenProfile?: () => void;
  /** Shown above the (empty) message list, e.g. who they are talking to. */
  emptyHint: string;
  /** Staff: a card after the messages, e.g. a partner's verification request to review in the chat. */
  footerCard?: ReactNode;
  /**
   * A visitor who is not logged in: the messages area shows the hint, and a tap anywhere on the message box opens
   * the login (number + OTP) on the right instead of typing. Once logged in, the same chat works as usual.
   */
  onRequireAuth?: () => void;
  /**
   * Member side: what the call buttons (message box and "call back") do instead of calling at once, e.g. first ask
   * whether it is about a running order. Left out (staff): the call starts straight away.
   */
  onCallSupport?: () => void;
  /** Staff: admin / manager may take the thread from the staff member handling it (support lock). */
  canTakeOver?: boolean;
  /** Staff actions in the message box's + (e.g. a partner's due reminder). Left out: the + says "coming soon". */
  plusMenu?: ComposerPlusItem[];
  /**
   * The other side's picture and name, for the round mark on a voice message: Support's own picture to a member,
   * the member's photo to staff (owner, 2026-12-29). My own voice messages wear my profile photo.
   */
  otherPhoto?: string | null;
  otherName?: string | null;
}

const formatTime = (isoDate: string) =>
  new Date(isoDate).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }).replace(':', '.');

const errorText = (error: unknown, fallback: string) => {
  const message = (error as { response?: { data?: { message?: string | string[] } } })?.response?.data?.message;
  return (Array.isArray(message) ? message[0] : message) || (error instanceof Error && error.message) || fallback;
};

/** Only our own upload folders are shown (the backend accepts no other path for these). */
const isUploadPath = (path: string | null | undefined, folder: string): path is string =>
  Boolean(path && path.startsWith(`/uploads/${folder}/`));

function SupportBubble({ message, isMine, threadId, onCall, otherReadAt, voicePhoto, voiceName }: {
  message: SupportMessage;
  isMine: boolean;
  threadId: string | null;
  onCall?: () => void;
  otherReadAt: string | null;
  /** Whose picture and name the voice message's round mark shows: mine on my side, the other side's on theirs. */
  voicePhoto: string | null;
  voiceName: string | null;
}) {
  const t = useT();
  const { type = 'TEXT', fileUrl } = message;
  // A call's history line (saved by the server when the call ended). 1-to-1: my side made it when it is on my side;
  // answered means both sides were in it.
  const callLog = type === 'CALL' ? parseCallLog(message.text) : null;
  if (callLog) {
    return <CallLogBubble log={callLog} isMine={isMine} isCaller={isMine} wasIn={callLog.outcome === 'COMPLETED'} scope="SUPPORT" scopeId={threadId} at={message.createdAt} onCall={onCall} />;
  }
  return (
    <div className={`w-fit max-w-[75%] shrink-0 rounded-[12px] px-[12px] py-[8px] text-ink ${isMine ? 'ml-auto bg-secondary' : 'bg-white'}`}>
      {type === 'AUDIO' && isUploadPath(fileUrl, 'voice-messages') && <VoiceMessagePlayer fileUrl={fileUrl} senderPhoto={voicePhoto} senderName={voiceName} isMine={isMine} />}
      {/* A photo: up to 260px wide; tap it to see it full screen here, with zoom (ImageViewer). */}
      {type === 'IMAGE' && isUploadPath(fileUrl, 'chat-images') && (
        <button type="button" onClick={() => useImageViewerStore.getState().open(uploadedFileSrc(fileUrl))} title={t('View it larger')} className={`block cursor-zoom-in ${message.text ? 'mb-[4px]' : ''}`}>
          {/* eslint-disable-next-line @next/next/no-img-element -- photos come from the backend's uploads folder */}
          <img src={uploadedFileSrc(fileUrl)} alt="Photo" loading="lazy" className="max-h-[320px] w-[260px] max-w-full rounded-[8px] bg-surface object-cover" />
        </button>
      )}
      {/* A PDF: its name in a card; opens in a new tab (the browser's own PDF viewer, with download). */}
      {type === 'FILE' && isUploadPath(fileUrl, 'chat-documents') ? (
        <a href={uploadedFileSrc(fileUrl)} target="_blank" rel="noopener noreferrer" title={t('Open the PDF')} className="flex min-w-[200px] items-center gap-[10px] rounded-[8px] bg-white/70 p-[8px] ring-1 ring-line transition-colors hover:bg-white">
          <span className="flex size-[36px] shrink-0 items-center justify-center rounded-[8px] bg-surface text-[#d64545]">
            <HugeiconsIcon icon={Pdf01Icon} size={22} />
          </span>
          <span className="flex min-w-0 flex-col">
            <span className="truncate text-[14px] font-semibold">{message.text || 'Document'}</span>
            <span className="text-[12px] font-medium text-muted">{t('PDF · tap to open')}</span>
          </span>
        </a>
      ) : (
        message.text && <p className="whitespace-pre-wrap break-words text-[14px] font-medium">{message.text}</p>
      )}
      <time className="mt-[2px] flex items-center justify-end gap-[4px] text-[11px] font-medium text-muted">
        {formatTime(message.createdAt)}
        {/* The ticks, as in an order chat: only on what I wrote, and only about the other side. */}
        {isMine && <SupportMessageTicks messageAt={message.createdAt} otherReadAt={otherReadAt} isFromSupport={message.fromSupport} />}
      </time>
    </div>
  );
}

/* One support conversation: header, messages and the message box. Used by staff and by partners/clients alike. */
export function SupportChatWindow({ userId, threadId, title, titleMark, subtitle, avatar, isViewerSupport, onBack, onOpenProfile, emptyHint, footerCard, onRequireAuth, onCallSupport, canTakeOver = false, plusMenu, otherPhoto, otherName }: SupportChatWindowProps) {
  const t = useT();
  // My own picture and name, for the round mark on the voice messages I sent.
  const me = useAuthStore((state) => state.user);
  // Staff: one person handles a thread at a time; the others read only (support lock). Members are never locked.
  const support = useSupportLock(userId, threadId, isViewerSupport);
  const isReadOnly = support.isLockedByOther || support.isWaiting;
  // Call button of the message box: group call in an order, 1-to-1 in support (docs/calls.md).
  const { startCall } = useCall();
  const callSupport = threadId && !isReadOnly ? onCallSupport ?? (() => void startCall({ scope: 'SUPPORT', scopeId: threadId })) : undefined;
  const [draft, setDraft] = useState('');
  const { messages, isLoading, older } = useSupportMessages(userId, threadId);
  // How far the other side has read this thread: what the ticks on my own messages say.
  const otherReadAt = useSupportReadState(userId, threadId);
  const sendMessage = useSendSupportMessage(userId, threadId);
  // Which file is being uploaded and sent, so the box shows a spinner on the right button.
  const [sendingFile, setSendingFile] = useState<'AUDIO' | 'IMAGE' | 'FILE' | null>(null);

  /** Uploads first, then sends the message that points at the upload. */
  const sendFile = async (kind: 'AUDIO' | 'IMAGE' | 'FILE', upload: () => Promise<SendSupportMessageInput>, fallback: string) => {
    if (threadId === null || sendingFile) return;
    setSendingFile(kind);
    try {
      await sendMessage.mutateAsync(await upload());
      support.markMine();
      return true;
    } catch (error) {
      toast.error(errorText(error, fallback));
      return false;
    } finally {
      setSendingFile(null);
    }
  };

  const handleSendVoice = (voice: RecordedVoice) =>
    void sendFile('AUDIO', async () => {
      const path = await chatService.uploadVoiceMessage(voice.audio, voice.extension);
      return { type: 'AUDIO', fileUrl: voiceFileUrl(path, voice.seconds) };
    }, 'The voice message could not be sent');

  const handleSendImage = (file: File, caption: string) =>
    void sendFile('IMAGE', async () => {
      const image = await compressImage(file).catch(() => {
        throw new Error('The picture could not be opened. Use a JPG or PNG.');
      });
      const path = await chatService.uploadChatImage(image.blob, image.extension);
      return { type: 'IMAGE', fileUrl: path, text: caption.trim() || undefined };
    }, 'The picture could not be sent').then((sent) => {
      if (sent && caption.trim()) setDraft('');
    });

  const handleSendDocument = (file: File) =>
    void sendFile('FILE', async () => {
      const path = await supportChatService.uploadDocument(file, file.name || 'document.pdf');
      return { type: 'FILE', fileUrl: path, text: (file.name || 'document.pdf').slice(0, 200) };
    }, 'The PDF could not be sent');

  const handleSend = () => {
    const text = draft.trim();
    if (!text || sendMessage.isPending) return;
    sendMessage.mutate(text, {
      onSuccess: () => {
        setDraft('');
        support.markMine();
      },
      onError: (error) => {
        const message = (error as { response?: { data?: { message?: string | string[] } } }).response?.data?.message;
        toast.error((Array.isArray(message) ? message[0] : message) ?? 'Message could not be sent');
      },
    });
  };

  return (
    <>
      <header className={`flex ${HEADER_BAR_HEIGHT_CLASS} shrink-0 items-center gap-[10px] border-b border-line bg-white px-[16px]`}>
        {onBack && (
          <button type="button" onClick={onBack} aria-label={t('Back')} className="cursor-pointer md:hidden">
            <HugeiconsIcon icon={ArrowLeft01Icon} size={22} className="text-ink" />
          </button>
        )}
        <button
          type="button"
          onClick={onOpenProfile}
          disabled={!onOpenProfile}
          title={onOpenProfile ? 'View details' : undefined}
          className="flex min-w-0 cursor-pointer items-center gap-[10px] text-left disabled:cursor-default"
        >
          {avatar}
          <span className="flex min-w-0 flex-col">
            <span className="flex min-w-0 items-center gap-[6px]">
              <span className="truncate text-[15px] font-semibold tracking-[-0.3px] text-ink">{title}</span>
              {titleMark}
            </span>
            {subtitle && <span className="truncate text-[12px] font-medium text-muted">{subtitle}</span>}
          </span>
        </button>
      </header>

      {/* Support lock: another staff member is handling this thread; this one reads only. */}
      {support.isLockedByOther && (
        <div className="flex shrink-0 items-center justify-between gap-[12px] border-b border-line bg-[#fff4e5] px-[16px] py-[8px]">
          <p className="min-w-0 text-[13px] font-medium text-[#b7791f]">
            <span className="font-semibold">{support.lock?.handler?.name ?? 'Another staff member'}</span> is handling support now. You can only read the messages.
          </p>
          {canTakeOver && (
            <button type="button" onClick={support.takeOver} className="h-[34px] shrink-0 cursor-pointer rounded-[10px] border border-chip bg-white px-[14px] text-[13px] font-semibold text-ink hover:bg-surface">
              {t('I will take it')}
            </button>
          )}
        </div>
      )}

      {/* Paged history: the newest messages first; older ones load as the reader scrolls up. */}
      <ChatHistoryScroll
        className="flex min-h-0 flex-1 flex-col gap-[8px] overflow-y-auto bg-surface p-[16px]"
        firstKey={messages[0]?.id}
        lastKey={footerCard ? `footer-${messages.at(-1)?.id ?? ''}` : messages.at(-1)?.id}
        lastIsMine={messages.at(-1)?.fromSupport === isViewerSupport}
        hasOlder={older.hasMore}
        isLoadingOlder={older.isLoading}
        onLoadOlder={older.load}
      >
        {isLoading && <LoadingState className="m-auto" />}
        {!isLoading && messages.length === 0 && !footerCard && <p className="m-auto text-center text-[14px] font-medium text-muted">{emptyHint}</p>}
        {/* A day pill before the first message of each day, like WhatsApp (owner, 2026-12-10). */}
        {daySeparatedNodes(
          messages,
          (message) => message.createdAt,
          (message) => (
            <SupportBubble
              key={message.id}
              message={message}
              isMine={message.fromSupport === isViewerSupport}
              threadId={threadId}
              onCall={callSupport}
              otherReadAt={otherReadAt}
              voicePhoto={message.fromSupport === isViewerSupport ? me?.profilePhoto ?? null : otherPhoto ?? null}
              voiceName={message.fromSupport === isViewerSupport ? me?.name ?? null : otherName ?? null}
            />
          ),
        )}
        {footerCard}
      </ChatHistoryScroll>

      {onRequireAuth ? (
        <div className="relative">
          <OrderChatComposer draft="" onDraftChange={() => {}} onSubmit={() => {}} canSend={false} isDisabled disabledHint="Log in to write a message" />
          {/* Covers the whole box, so any tap (text, attach, voice, send) asks for the login. */}
          <button type="button" onClick={onRequireAuth} aria-label={t('Log in to write a message')} className="absolute inset-0 cursor-pointer" />
        </div>
      ) : (
        <OrderChatComposer
          draft={draft}
          onDraftChange={(text) => {
            setDraft(text);
            support.touch();
          }}
          onSubmit={handleSend}
          canSend={draft.trim().length > 0 && threadId !== null && !sendMessage.isPending && !isReadOnly}
          isDisabled={threadId === null || isReadOnly}
          disabledHint={support.isLockedByOther ? `${support.lock?.handler?.name ?? 'Someone else'} is handling support` : undefined}
          onSendVoice={handleSendVoice}
          isSendingVoice={sendingFile === 'AUDIO'}
          onSendImage={handleSendImage}
          isSendingImage={sendingFile === 'IMAGE'}
          onSendDocument={handleSendDocument}
          isSendingDocument={sendingFile === 'FILE'}
          onCall={callSupport}
          plusMenu={plusMenu?.length ? plusMenu : undefined}
        />
      )}
    </>
  );
}
