'use client';

import type { Order } from '@/types/order.types';
import { useOrderScheduleChange } from '@/hooks/useOrderScheduleChange';
import { ScheduleChangeDialog } from './ScheduleChangeDialog';

/*
 * The "Change schedule" dialog as every side of an order opens it: pick a day and an hour, and the ask goes to
 * the other side (staff change it straight away). The client's, the partner's and the staff's view each wrote
 * the same four lines, including the same mutate call.
 *
 * It reads useOrderScheduleChange itself. That is the same react-query key the workspace around it already
 * reads for `pending`, so this costs no extra request.
 */
export function OrderScheduleChangeDialog({ order, userId, onClose }: { order: Order; userId: string; onClose: () => void }) {
  const schedule = useOrderScheduleChange(order, userId);
  return (
    <ScheduleChangeDialog
      order={order}
      onClose={onClose}
      onConfirm={(date, timeSlot) => schedule.request.mutate({ scheduledDate: date, timeSlot })}
    />
  );
}
