'use client';

import { ReactNode, useEffect, useRef, useState } from 'react';
import { HugeiconsIcon, IconSvgElement } from '@hugeicons/react';
import { Attachment01Icon, CallIcon, Cancel01Icon, Delete02Icon, Loading03Icon, Mic01Icon, PlusSignIcon, SentIcon } from '@hugeicons/core-free-icons';
import { toast } from 'sonner';
import { CHAT_IMAGE_TYPES } from '@/lib/image-compress';
import { RecordedVoice, useVoiceRecorder } from '@/hooks/useVoiceRecorder';
import { formatVoiceTime } from '@/lib/voice-message';
import { useT } from '@/lib/i18n';
import { VoiceWaveform } from './VoiceWaveform';
import { ComingSoonDialog } from '../partner/ComingSoonDialog';

interface OrderChatComposerProps {
  draft: string;
  onDraftChange: (text: string) => void;
  onSubmit: () => void;
  canSend: boolean;
  /** A closed order's chat stays readable but cannot take new messages. */
  isDisabled?: boolean;
  /** Shown in the box while it is disabled, e.g. why the chat has not started yet. */
  disabledHint?: string;
  /** Role-specific buttons after the box, e.g. the partner's + menu of job actions. */
  actions?: ReactNode;
  /** `actions` already holds this role's own + menu (partner / specialist), so the default + is left out. */
  hasOwnPlusMenu?: boolean;
  /**
   * Entries for the default + (e.g. the client's and staff's Invoice). Given: the + opens this menu and stays usable
   * after the chat closes, so a completed order's invoice can still be printed. Left out: the + says "coming soon".
   */
  plusMenu?: ComposerPlusItem[];
  /** Given: the mic records a voice message and hands it here to send. Left out: the mic says "coming soon". */
  onSendVoice?: (voice: RecordedVoice) => void;
  /** A voice message is being uploaded and sent. */
  isSendingVoice?: boolean;
  /**
   * Given: attach picks a photo (camera or gallery, JPG / PNG), shown small in the box until sent; what is typed goes
   * with it as its caption. Left out: attach says "coming soon".
   */
  onSendImage?: (file: File, caption: string) => void;
  /** A photo is being shrunk, uploaded and sent. */
  isSendingImage?: boolean;
  /**
   * Given (Support chat): attach also takes a PDF (up to 10 MB), sent at once as a document. Left out: photos only, as
   * in the order chats.
   */
  onSendDocument?: (file: File) => void;
  /** A PDF is being uploaded and sent. */
  isSendingDocument?: boolean;
  /**
   * Given: the call button starts a call (useCall().startCall, docs/calls.md). Left out: it says "coming soon".
   * Stays usable only while the chat is open, like sending.
   */
  onCall?: () => void;
}

const PDF_TYPE = 'application/pdf';
const PDF_MAX_BYTES = 10 * 1024 * 1024;

export interface ComposerPlusItem {
  id: string;
  label: string;
  icon: IconSvgElement;
  isEnabled: boolean;
  onSelect: () => void;
}

const iconButton = 'flex size-[32px] shrink-0 cursor-pointer items-center justify-center rounded-full text-ink transition-colors hover:bg-surface disabled:cursor-not-allowed disabled:opacity-40';

/*
 * The one message box of every chat, for every role (client, partner, specialist, staff, support): attach, type,
 * voice message, and on the right call (empty box) or send (something typed). Roles add their own buttons through
 * `actions`. Every chat ends with a green +: a role's own + menu, or else this one. Voice: tap the mic to record (the
 * box shows a red dot and the time), then the bin throws it away or send sends it, as in WhatsApp. Attach sends a
 * photo (shrunk in the browser first). Call works where the page passes onCall (order chats, support); the
 * default + is not built yet and says so.
 */
export function OrderChatComposer({ draft, onDraftChange, onSubmit, canSend, isDisabled = false, disabledHint, actions, hasOwnPlusMenu = false, plusMenu, onSendVoice, isSendingVoice = false, onSendImage, isSendingImage = false, onSendDocument, isSendingDocument = false, onCall }: OrderChatComposerProps) {
  const t = useT();
  const [isComingSoonOpen, setIsComingSoonOpen] = useState(false);
  const [isPlusMenuOpen, setIsPlusMenuOpen] = useState(false);
  const plusMenuRef = useRef<HTMLDivElement>(null);
  const hasPlusMenu = Boolean(plusMenu && plusMenu.length > 0);
  useEffect(() => {
    if (!isPlusMenuOpen) return;
    const closeOnOutsideClick = (event: MouseEvent) => {
      if (!plusMenuRef.current?.contains(event.target as Node)) setIsPlusMenuOpen(false);
    };
    document.addEventListener('mousedown', closeOnOutsideClick);
    return () => document.removeEventListener('mousedown', closeOnOutsideClick);
  }, [isPlusMenuOpen]);
  const comingSoon = () => setIsComingSoonOpen(true);
  const hasText = draft.trim().length > 0;
  // The photo picked to send, with a small preview of it in the box.
  const photoInputRef = useRef<HTMLInputElement>(null);
  const [photo, setPhoto] = useState<{ file: File; previewUrl: string } | null>(null);
  useEffect(() => () => {
    if (photo) URL.revokeObjectURL(photo.previewUrl);
  }, [photo]);
  const pickPhoto = (file: File | undefined) => {
    if (!file) return;
    if (onSendDocument && (file.type === PDF_TYPE || file.name.toLowerCase().endsWith('.pdf'))) {
      if (file.size > PDF_MAX_BYTES) toast.error(t('A PDF can be at most 10 MB'));
      else onSendDocument(file);
      return;
    }
    if (!CHAT_IMAGE_TYPES.includes(file.type)) {
      if (onSendDocument) {
        toast.error(t('Only an image (JPG or PNG) or a PDF can be sent'));
        return;
      }
      toast.error(t('Only an image (JPG or PNG) can be sent'));
      return;
    }
    setPhoto({ file, previewUrl: URL.createObjectURL(file) });
  };
  const canSendPhoto = photo !== null && !isDisabled && !isSendingImage;
  const voice = useVoiceRecorder((recorded) => onSendVoice?.(recorded));
  // A chat that closes mid-recording throws the recording away.
  useEffect(() => {
    if (isDisabled && voice.isRecording) voice.cancel();
  }, [isDisabled, voice]);

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        if (photo) {
          if (!canSendPhoto) return;
          onSendImage?.(photo.file, draft);
          setPhoto(null);
          return;
        }
        onSubmit();
      }}
      className="flex shrink-0 items-center gap-[10px] bg-surface px-[16px] pb-[16px] pt-[8px]"
    >
      {voice.isRecording || isSendingVoice ? (
        <div className="flex h-[48px] min-w-0 flex-1 items-center gap-[10px] rounded-[24px] bg-white px-[8px] shadow-sm">
          <button type="button" onClick={voice.cancel} disabled={!voice.isRecording} aria-label={t('Discard voice message')} title={t('Discard')} className={`${iconButton} text-[#d64545]`}>
            <HugeiconsIcon icon={Delete02Icon} size={20} />
          </button>
          <span className="flex min-w-0 flex-1 items-center gap-[8px] text-[14px] font-semibold text-ink">
            {voice.isRecording ? (
              <>
                <span className="size-[10px] shrink-0 animate-pulse rounded-full bg-[#d64545]" />
                {formatVoiceTime(voice.seconds)}
                {/* The live sound bars, so it is plain the microphone is hearing (WhatsApp / Messenger style). */}
                <VoiceWaveform stream={voice.stream} />
              </>
            ) : (
              <span className="truncate text-[13px] font-medium text-muted">{t('Sending the voice message...')}</span>
            )}
          </span>
          <button type="button" onClick={voice.finish} disabled={!voice.isRecording} aria-label={t('Send voice message')} title={t('Send')} className="flex size-[36px] shrink-0 cursor-pointer items-center justify-center rounded-full bg-primary text-white transition-colors hover:bg-primary/90 disabled:bg-primary-disabled">
            <HugeiconsIcon icon={SentIcon} size={18} />
          </button>
        </div>
      ) : (
      <div className="flex h-[48px] min-w-0 flex-1 items-center gap-[6px] rounded-[24px] bg-white px-[8px] shadow-sm">
        {/* No capture attribute: a phone offers both the camera and the gallery. */}
        <input
          ref={photoInputRef}
          type="file"
          accept={(onSendDocument ? [...CHAT_IMAGE_TYPES, PDF_TYPE] : CHAT_IMAGE_TYPES).join(',')}
          className="hidden"
          onChange={(event) => {
            pickPhoto(event.target.files?.[0]);
            // The same photo can be picked again after it is removed.
            event.target.value = '';
          }}
        />
        {photo ? (
          <span className="relative size-[36px] shrink-0">
            {/* eslint-disable-next-line @next/next/no-img-element -- a local preview (blob: URL) of the picked photo */}
            <img src={photo.previewUrl} alt={t('Photo')} className="size-full rounded-[8px] object-cover ring-1 ring-line" />
            <button type="button" onClick={() => setPhoto(null)} aria-label={t('Remove photo')} title={t('Remove the photo')} className="absolute -right-[6px] -top-[6px] flex size-[18px] cursor-pointer items-center justify-center rounded-full bg-ink text-white">
              <HugeiconsIcon icon={Cancel01Icon} size={11} strokeWidth={2.5} />
            </button>
          </span>
        ) : isSendingImage || isSendingDocument ? (
          <span className={`${iconButton} cursor-default text-muted`} title={t(isSendingDocument ? 'Sending the PDF...' : 'Sending the photo...')} aria-label={t('Sending file')}>
            <HugeiconsIcon icon={Loading03Icon} size={20} className="animate-spin" />
          </span>
        ) : (
          <button type="button" onClick={onSendImage || onSendDocument ? () => photoInputRef.current?.click() : comingSoon} disabled={isDisabled} aria-label={t('Attach photo')} title={t(onSendDocument ? 'Send a photo or a PDF' : 'Send a photo')} className={iconButton}>
            <HugeiconsIcon icon={Attachment01Icon} size={20} />
          </button>
        )}

        <input
          value={draft}
          onChange={(event) => onDraftChange(event.target.value)}
          maxLength={1000}
          disabled={isDisabled}
          placeholder={isDisabled && disabledHint ? disabledHint : photo ? t('Write something with the photo (optional)') : t('Type a message')}
          className="min-w-0 flex-1 bg-transparent px-[4px] text-[14px] font-medium text-ink outline-none placeholder:text-muted"
        />

        <button type="button" onClick={onSendVoice ? () => void voice.start() : comingSoon} disabled={isDisabled} aria-label={t('Voice message')} title={t('Voice message')} className={iconButton}>
          <HugeiconsIcon icon={Mic01Icon} size={20} />
        </button>

        {/* Something typed or a photo picked: send it. Nothing: call. */}
        {hasText || photo ? (
          <button type="submit" disabled={photo ? !canSendPhoto : !canSend || isDisabled} aria-label={t('Send message')} title={t('Send')} className="flex size-[36px] shrink-0 cursor-pointer items-center justify-center rounded-full bg-primary text-white transition-colors hover:bg-primary/90 disabled:bg-primary-disabled">
            <HugeiconsIcon icon={SentIcon} size={18} />
          </button>
        ) : (
          <button type="button" onClick={onCall ?? comingSoon} disabled={isDisabled} aria-label={t('Call')} title={t('Call')} className="flex size-[36px] shrink-0 cursor-pointer items-center justify-center rounded-full bg-primary text-white transition-colors hover:bg-primary/90 disabled:bg-primary-disabled">
            <HugeiconsIcon icon={CallIcon} size={18} />
          </button>
        )}
      </div>
      )}

      {actions}

      {!hasOwnPlusMenu && !hasPlusMenu && (
        <button
          type="button"
          onClick={comingSoon}
          disabled={isDisabled}
          aria-label={t('More')}
          title={t('More')}
          className="plus-outline flex size-[40px] shrink-0 cursor-pointer items-center justify-center rounded-full transition-transform hover:scale-105 disabled:cursor-not-allowed disabled:hover:scale-100"
        >
          <HugeiconsIcon icon={PlusSignIcon} size={20} strokeWidth={2} />
        </button>
      )}

      {!hasOwnPlusMenu && hasPlusMenu && (
        <div ref={plusMenuRef} className="relative shrink-0">
          <button
            type="button"
            onClick={() => setIsPlusMenuOpen((isOpen) => !isOpen)}
            aria-label={t('More')}
            aria-expanded={isPlusMenuOpen}
            title={t('More')}
            className="plus-outline flex size-[40px] shrink-0 cursor-pointer items-center justify-center rounded-full transition-transform hover:scale-105"
          >
            <HugeiconsIcon icon={PlusSignIcon} size={20} strokeWidth={2} />
          </button>
          {isPlusMenuOpen && (
            <div role="menu" className="absolute bottom-[48px] right-0 z-30 w-[220px] rounded-[12px] border border-line bg-white p-[6px] shadow-lg">
              {plusMenu?.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  role="menuitem"
                  disabled={!item.isEnabled}
                  onClick={() => {
                    setIsPlusMenuOpen(false);
                    item.onSelect();
                  }}
                  className="flex w-full cursor-pointer items-center gap-[10px] rounded-[8px] px-[10px] py-[10px] text-left text-[14px] font-semibold text-ink hover:bg-surface disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent"
                >
                  <HugeiconsIcon icon={item.icon} size={18} />
                  {t(item.label)}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {isComingSoonOpen && <ComingSoonDialog onClose={() => setIsComingSoonOpen(false)} />}
    </form>
  );
}
