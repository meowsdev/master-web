'use client';

import { HugeiconsIcon } from '@hugeicons/react';
import { CallIncoming01Icon, CallMissed01Icon, CallOutgoing01Icon, Video01Icon } from '@hugeicons/core-free-icons';
import { CallLog, describeCallLog, formatCallDuration } from '@/lib/call/call-log';

const DIRECTION_ICON = { outgoing: CallOutgoing01Icon, incoming: CallIncoming01Icon, missed: CallMissed01Icon } as const;

/*
 * A call as a chat list row's last-message line, like WhatsApp: the right arrow (outgoing, incoming, missed in red;
 * a camera for a video call that was not missed), what happened and, when answered, how long. Same wording as the
 * call's card in the chat (CallLogBubble), from the same describeCallLog().
 */
export function CallLogPreview({ log, isCaller, wasIn, className = '' }: {
  log: CallLog;
  /** I (in support: my side) made the call. */
  isCaller: boolean;
  /** I was in the call. */
  wasIn: boolean;
  className?: string;
}) {
  const view = describeCallLog(log, { isCaller, wasIn });
  const icon = log.media === 'VIDEO' && !view.isMissed ? Video01Icon : DIRECTION_ICON[view.direction];
  const length = log.outcome === 'COMPLETED' ? formatCallDuration(log.durationSec) : null;
  return (
    <span className={`flex min-w-0 items-center gap-[4px] ${className}`}>
      <HugeiconsIcon icon={icon} size={16} strokeWidth={2} className={`shrink-0 ${view.isMissed ? 'text-[#d64545]' : 'text-primary'}`} />
      <span className={`truncate ${view.isMissed ? 'text-[#d64545]' : ''}`}>{length ? `${view.title} · ${length}` : view.title}</span>
    </span>
  );
}
