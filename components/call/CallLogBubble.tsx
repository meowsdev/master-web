'use client';

import { HugeiconsIcon } from '@hugeicons/react';
import { CallIcon, CallIncoming01Icon, CallMissed01Icon, CallOutgoing01Icon, Video01Icon } from '@hugeicons/core-free-icons';
import { useCall } from '@/hooks/useCall';
import type { CallScope } from '@/lib/call/call-types';
import { CallLog, describeCallLog } from '@/lib/call/call-log';

const DIRECTION_ICON = { outgoing: CallOutgoing01Icon, incoming: CallIncoming01Icon, missed: CallMissed01Icon } as const;

const formatTime = (isoDate: string) =>
  new Date(isoDate).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }).replace(':', '.');

/*
 * One call in a chat's history, like WhatsApp: the arrow (out / in / missed, red when missed), what happened, how
 * long it lasted (or that nobody answered), the time, and a button to call again from this chat. Used by every chat
 * (order chats through MessageBubble, the support chat through SupportChatWindow).
 */
export function CallLogBubble({ log, isMine, isCaller, wasIn, scope, scopeId, at, onCall }: {
  log: CallLog;
  /** On my side of the chat (right), like my own messages. */
  isMine: boolean;
  /** I (in support: my side) made the call. */
  isCaller: boolean;
  /** I was in the call. */
  wasIn: boolean;
  scope: CallScope;
  /** Order id or support thread id: where "call back" calls. null: no button. */
  scopeId: string | null;
  at: string;
  /** Optional: what "call back" does instead of calling at once (the support chat may ask first). */
  onCall?: () => void;
}) {
  const { startCall, isInCall } = useCall();
  const view = describeCallLog(log, { isCaller, wasIn });
  const tone = view.isMissed ? 'text-[#d64545]' : 'text-primary';

  return (
    <div className={`w-[280px] max-w-[85%] shrink-0 rounded-[12px] px-[12px] py-[10px] text-ink ${isMine ? 'ml-auto bg-secondary' : 'bg-white'}`}>
      <div className="flex items-center gap-[10px]">
        <span className={`flex size-[40px] shrink-0 items-center justify-center rounded-full bg-white ${tone}`}>
          <HugeiconsIcon icon={log.media === 'VIDEO' ? Video01Icon : DIRECTION_ICON[view.direction]} size={20} />
        </span>
        <span className="flex min-w-0 flex-1 flex-col">
          <span className={`truncate text-[14px] font-semibold ${view.isMissed ? 'text-[#d64545]' : 'text-ink'}`}>{view.title}</span>
          <span className="truncate text-[12px] font-medium text-muted">{view.detail}</span>
        </span>
        <time className="shrink-0 self-end text-[11px] font-medium text-muted">{formatTime(at)}</time>
      </div>
      {scopeId && (
        <button
          type="button"
          disabled={isInCall}
          // Calls back by voice (video has no button of its own yet).
          onClick={() => (onCall ? onCall() : void startCall({ scope, scopeId }))}
          className="mt-[10px] flex h-[40px] w-full cursor-pointer items-center justify-center gap-[8px] rounded-[10px] border border-chip bg-white text-[14px] font-semibold text-ink disabled:cursor-not-allowed disabled:opacity-60"
        >
          <HugeiconsIcon icon={CallIcon} size={18} />
          {view.actionLabel}
        </button>
      )}
    </div>
  );
}
