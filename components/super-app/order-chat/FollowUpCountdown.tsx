'use client';

import { HugeiconsIcon } from '@hugeicons/react';
import { CallOutgoing01Icon } from '@hugeicons/core-free-icons';
import { followUpState, hasFollowUp } from '@/lib/follow-up';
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
  const label = state.isMissed ? 'Follow-up missed' : state.isOverdue ? 'Follow-up overdue' : 'Follow-up';

  if (variant === 'row') {
    return (
      <span title={label} className={`flex shrink-0 items-center gap-[3px] rounded-full px-[6px] py-[1px] text-[11px] font-semibold tabular-nums ${tone}`}>
        <HugeiconsIcon icon={CallOutgoing01Icon} size={11} />
        {state.isMissed ? 'Missed ' : state.isOverdue && 'Overdue '}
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
 * A held order's follow-up with the client (lib/follow-up.ts): staff's Unassigned order, or a running hold (staff
 * and its partner / specialist; the client never has the time). Shown from the start of its day (Dhaka), counting
<<<<<<< Updated upstream
 * down to the second; after its time, how long it is overdue, and "মিস" once a running hold's slot is over.
=======
 * down to the second; after its time, how long it is overdue, and "Missed" once a running hold's slot is over.
>>>>>>> Stashed changes
 */
export function FollowUpCountdown({ order, variant }: { order: Order; variant: 'header' | 'row' }) {
  if (!hasFollowUp(order)) return null;
  return <Ticking order={order} variant={variant} />;
}
