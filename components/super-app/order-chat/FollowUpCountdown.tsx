'use client';

import { HugeiconsIcon } from '@hugeicons/react';
import { CallOutgoing01Icon } from '@hugeicons/core-free-icons';
import { followUpState, isUnassignedHold } from '@/lib/follow-up';
import { formatCountdown } from '@/lib/order-countdown';
import { Order } from '@/types/order.types';
import { useSecondTick } from './OrderCountdown';

function Ticking({ order, variant }: { order: Order; variant: 'header' | 'row' }) {
  const now = useSecondTick();
  const state = followUpState(order, now);
  if (!state) return null;
  // Due today: warning amber, counting down. Missed: danger red, how long ago.
  const tone = state.isOverdue ? 'bg-[#fdecec] text-[#d64545]' : 'bg-[#fff4e5] text-[#b7791f]';
  const time = formatCountdown(state.ms);
  const label = state.isOverdue ? 'ফলো-আপ বাকি' : 'ফলো-আপ';

  if (variant === 'row') {
    return (
      <span title={label} className={`flex shrink-0 items-center gap-[3px] rounded-full px-[6px] py-[1px] text-[11px] font-semibold tabular-nums ${tone}`}>
        <HugeiconsIcon icon={CallOutgoing01Icon} size={11} />
        {state.isOverdue && 'বাকি '}
        {time}
      </span>
    );
  }
  return (
    <span className={`flex shrink-0 items-center gap-[6px] rounded-[10px] px-[10px] py-[6px] text-[13px] font-semibold tabular-nums ${tone}`}>
      <HugeiconsIcon icon={CallOutgoing01Icon} size={16} />
      <span className="hidden sm:inline">{label}:</span>
      {time}
    </span>
  );
}

/*
 * Staff only: an Unassigned order's follow-up with the customer (lib/follow-up.ts). Shown from the start of its day
 * (Dhaka), counting down to the second; after its time, how long it is overdue.
 */
export function FollowUpCountdown({ order, variant }: { order: Order; variant: 'header' | 'row' }) {
  if (!isUnassignedHold(order) || !order.followUpAt) return null;
  return <Ticking order={order} variant={variant} />;
}
