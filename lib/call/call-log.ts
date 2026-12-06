/*
 * A call's history line in a chat (WhatsApp / Messenger style), saved by the backend when a call ends
 * (master-backend/src/modules/calls/call-log.ts, same shape). It arrives as a chat message whose text is this JSON:
 * an order chat's SYSTEM message, or a support message of type 'CALL'. The backend only adds fields.
 */
export type CallLogOutcome = 'COMPLETED' | 'NO_ANSWER' | 'DECLINED' | 'CANCELLED';

export interface CallLog {
  type: 'CALL_LOG';
  v: number;
  callId: string;
  mode: 'GROUP' | 'DIRECT';
  media: 'AUDIO' | 'VIDEO';
  caller: { userId: string; name: string };
  outcome: CallLogOutcome;
  startedAt: string | null;
  endedAt: string;
  durationSec: number;
  joined: { userId: string; name: string }[];
}

/** The log in a message's text, or null when it is any other message. */
export function parseCallLog(text: string | null | undefined): CallLog | null {
  if (!text || !text.startsWith('{')) return null;
  try {
    const value = JSON.parse(text) as Partial<CallLog>;
    return value?.type === 'CALL_LOG' ? (value as CallLog) : null;
  } catch {
    return null;
  }
}

/** m:ss, or h:mm:ss past an hour. */
export function formatCallDuration(totalSec: number) {
  const two = (value: number) => String(value).padStart(2, '0');
  const hours = Math.floor(totalSec / 3600);
  const minutes = Math.floor((totalSec % 3600) / 60);
  const seconds = totalSec % 60;
  return hours > 0 ? `${hours}:${two(minutes)}:${two(seconds)}` : `${minutes}:${two(seconds)}`;
}

/** "2 মিনিট 35 সেকেন্ড", for the detail line. */
export function spokenDuration(totalSec: number) {
  const hours = Math.floor(totalSec / 3600);
  const minutes = Math.floor((totalSec % 3600) / 60);
  const seconds = totalSec % 60;
  const parts = [hours ? `${hours} ঘণ্টা` : '', minutes ? `${minutes} মিনিট` : '', seconds || (!hours && !minutes) ? `${seconds} সেকেন্ড` : ''];
  return parts.filter(Boolean).join(' ');
}

export type CallLogDirection = 'outgoing' | 'incoming' | 'missed';

export interface CallLogView {
  title: string;
  detail: string;
  direction: CallLogDirection;
  /** The red, missed look. */
  isMissed: boolean;
  /** The button: call again (I called) or call back (they called / I missed it). */
  actionLabel: string;
}

/**
 * How one person sees a call log. `isCaller`: I (or, in support, my side) made the call. `wasIn`: I was in it.
 */
export function describeCallLog(log: CallLog, { isCaller, wasIn }: { isCaller: boolean; wasIn: boolean }): CallLogView {
  const media = log.media === 'VIDEO' ? 'ভিডিও কল' : 'ভয়েস কল';
  const isGroup = log.mode === 'GROUP';
  const people = log.joined.length;

  if (log.outcome === 'COMPLETED') {
    if (wasIn || isCaller) {
      return {
        title: isGroup ? `গ্রুপ ${media}` : isCaller ? `আউটগোয়িং ${media}` : `ইনকামিং ${media}`,
        detail: [spokenDuration(log.durationSec), isGroup ? `${people} জন` : ''].filter(Boolean).join(' · '),
        direction: isCaller ? 'outgoing' : 'incoming',
        isMissed: false,
        actionLabel: 'আবার কল করুন',
      };
    }
    // A group call that went on without me (I was busy, or never picked up).
    return {
      title: `মিসড গ্রুপ ${media}`,
      detail: `${people} জন কথা বলেছেন · ${formatCallDuration(log.durationSec)}`,
      direction: 'missed',
      isMissed: true,
      actionLabel: 'কল ব্যাক',
    };
  }

  if (isCaller) {
    const why = log.outcome === 'DECLINED' ? 'ধরা হয়নি (কেটে দিয়েছেন)' : log.outcome === 'CANCELLED' ? 'বাতিল করেছেন' : 'কেউ ধরেনি';
    return { title: `আউটগোয়িং ${media}`, detail: why, direction: 'outgoing', isMissed: false, actionLabel: 'আবার কল করুন' };
  }
  return { title: `মিসড ${media}`, detail: `${log.caller.name} কল করেছিলেন`, direction: 'missed', isMissed: true, actionLabel: 'কল ব্যাক' };
}
