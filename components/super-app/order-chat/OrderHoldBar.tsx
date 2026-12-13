'use client';

import { HugeiconsIcon } from '@hugeicons/react';
import { CheckmarkCircle02Icon, PauseCircleIcon } from '@hugeicons/core-free-icons';
import { Order } from '@/types/order.types';
import { isOrderOnHold } from '../order-list-filters';
import { formatFollowUpAt, isRunningHold, isUnassignedHold, isUnservedHold } from '@/lib/follow-up';
import { waitingCompletion } from '@/lib/completion-review';

/*
 * Under the order header on every role's screen while the order is held: that it is paused, and why. Holding and
 * resuming are done from the status box in the header.
 */
export function OrderHoldBanner({ order }: { order: Order }) {
  if (!isOrderOnHold(order)) return null;
  return (
    <div className="flex shrink-0 items-center gap-[6px] border-b border-line bg-[#fff4e5] px-[16px] py-[10px] text-[13px] font-medium text-[#b7791f]">
      <HugeiconsIcon icon={PauseCircleIcon} size={18} strokeWidth={1.8} className="shrink-0" />
      <span className="min-w-0 truncate">
<<<<<<< Updated upstream
        <span className="font-semibold">{isUnservedHold(order) ? 'Unserved' : isUnassignedHold(order) ? 'Unassigned · পার্টনার দেওয়া হয়নি' : 'Hold-এ আছে'}</span>
        {order.holdReason ? ` · ${order.holdReason}` : ''}
        {/* The follow-up with the client: staff and the partner / specialist have it; the client never does. */}
        {isRunningHold(order) && order.followUpAt && <span className="font-semibold"> · ফলো-আপ: {formatFollowUpAt(order.followUpAt)}</span>}
=======
        <span className="font-semibold">{isUnservedHold(order) ? 'Unserved' : isUnassignedHold(order) ? 'Unassigned · no partner yet' : 'On hold'}</span>
        {order.holdReason ? ` · ${order.holdReason}` : ''}
        {/* The follow-up with the client: staff and the partner / specialist have it; the client never does. */}
        {isRunningHold(order) && order.followUpAt && <span className="font-semibold"> · follow-up: {formatFollowUpAt(order.followUpAt)}</span>}
>>>>>>> Stashed changes
      </span>
    </div>
  );
}

/*
 * The client's screen while the partner's / specialist's Work Complete waits for an admin: the work is done and
 * the bill is being checked. Rating and review open once it is approved.
 */
export function OrderCompletionCheckBanner({ order }: { order: Order }) {
  if (!waitingCompletion(order)) return null;
  return (
    <div className="flex shrink-0 items-center gap-[6px] border-b border-line bg-secondary/60 px-[16px] py-[10px] text-[13px] font-medium text-ink">
      <HugeiconsIcon icon={CheckmarkCircle02Icon} size={18} strokeWidth={1.8} className="shrink-0 text-primary" />
      <span className="min-w-0">
        <span className="font-semibold">Work done, being checked</span> · the order completes once the amounts are checked.
      </span>
    </div>
  );
}
