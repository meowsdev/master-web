'use client';

import { HugeiconsIcon } from '@hugeicons/react';
import { CallIcon } from '@hugeicons/core-free-icons';
import type { CallScope } from '@/lib/call/call-types';
import { useCall, useScopeCall } from '@/hooks/useCall';
import { useCallStore } from '@/store/useCallStore';
import { useCallClock } from './CallScreen';
import { useT } from '@/lib/i18n';

/*
 * "Ongoing call · Join now" at the top of a chat (docs/calls.md): a group call is running in this order and this
 * person is not in it (missed the ring, was busy, declined, or hung up and wants back in). It appears and goes away
 * live (socket `call:scope-update`), with who is talking and for how long.
 */
export function OngoingCallBar({ scope, scopeId }: { scope: CallScope; scopeId: string }) {
  const t = useT();
  const call = useScopeCall(scope, scopeId);
  const myCallId = useCallStore((state) => (state.status === 'idle' || state.status === 'ended' ? null : state.call?.id ?? null));
  const { joinCall } = useCall();
  const clock = useCallClock(call?.startedAt);

  if (!call || call.participants.length === 0 || myCallId === call.id) return null;
  const names = [...new Set(call.participants.map((person) => person.name))];
  return (
    <div className="flex shrink-0 items-center gap-[12px] border-b border-line bg-secondary/40 px-[16px] py-[8px]">
      <span className="relative flex size-[32px] shrink-0 items-center justify-center rounded-full bg-primary text-white">
        <HugeiconsIcon icon={CallIcon} size={16} />
        <span className="absolute -right-[1px] -top-[1px] size-[9px] animate-pulse rounded-full border-2 border-white bg-primary" />
      </span>
      <p className="min-w-0 flex-1 text-[13px] font-medium text-ink">
        <span className="font-semibold">{call.kind === 'VIDEO' ? t('Video call in progress') : t('Call in progress')}</span>
        {clock ? ` · ${clock}` : ` · ${t('Ringing')}`}
        <span className="block truncate text-muted">
          {names.length} {t('people talking')}: {names.join(', ')}
        </span>
      </p>
      <button
        type="button"
        onClick={() => void joinCall(call)}
        className="h-[40px] shrink-0 cursor-pointer rounded-[10px] bg-primary px-[20px] text-[14px] font-semibold text-white hover:bg-primary/90"
      >
        {t('Join now')}
      </button>
    </div>
  );
}
