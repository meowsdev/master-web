import { Message, MessageType } from '@/types/chat.types';
import { useOrderPanelStore } from '@/store/useOrderPanelStore';
import { formatMessageTime } from './order-labels';
import { VoiceMessagePlayer } from './VoiceMessagePlayer';


/** WhatsApp gives each group member their own name colour; the same person always gets the same one. */
const NAME_COLORS = ['#1f7aec', '#d6336c', '#e8590c', '#2b8a3e', '#7048e8', '#0c8599', '#c2255c', '#5c940d'];
const nameColor = (senderId: string) => {
  let hash = 0;
  for (const char of senderId) hash = (hash * 31 + char.charCodeAt(0)) | 0;
  return NAME_COLORS[Math.abs(hash) % NAME_COLORS.length];
};

const ROLE_LABELS: Record<string, string> = {
  CUSTOMER: 'Customer',
  PROVIDER: 'Provider',
  TECHNICIAN: 'Technician',
  ADMIN: 'Admin',
  MANAGER: 'Manager',
  SUPPORT: 'Support',
  COUNSELOR: 'Counselor',
};

/* A chat message (typed, or a voice message): mine on the right (mint), theirs on the left (white) with the sender's name on top. */
export function MessageBubble({ message, isMine }: { message: Message; isMine: boolean }) {
  const senderName = message.sender?.displayName || message.sender?.name;
  const roleLabel = message.sender?.role ? ROLE_LABELS[message.sender.role] : undefined;

  return (
    <div
      className={`max-w-[75%] rounded-[12px] px-[12px] py-[8px] text-ink ${isMine ? 'ml-auto bg-secondary' : 'bg-white'}`}
    >
      {!isMine && senderName && (
        <p className="mb-[2px] flex items-baseline gap-[6px] text-[13px] font-semibold leading-tight">
          {/* Tapping the name opens who they are on the right, like WhatsApp's contact info. */}
          <button
            type="button"
            onClick={() => useOrderPanelStore.getState().open(message.senderId, 'userProfile')}
            title="View profile"
            className="cursor-pointer truncate font-semibold hover:underline"
            style={{ color: nameColor(message.senderId) }}
          >
            {senderName}
          </button>
          {roleLabel && <span className="shrink-0 text-[11px] font-medium text-muted">{roleLabel}</span>}
        </p>
      )}
      {message.type === MessageType.AUDIO && message.fileUrl && <VoiceMessagePlayer fileUrl={message.fileUrl} />}
      {message.text && <p className="whitespace-pre-wrap break-words text-[14px] font-medium">{message.text}</p>}
      <time className="mt-[2px] block text-right text-[11px] font-medium text-muted">{formatMessageTime(message.createdAt)}</time>
    </div>
  );
}
