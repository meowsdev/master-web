'use client';

import { SchedulePickerDialog } from '@/components/modals/place-order/SchedulePickerDialog';
import { useScheduleHourSlots } from '@/hooks/useOrderScheduleChange';
import { isDeadlineOrder } from '@/lib/schedule-change';
import { Order } from '@/types/order.types';

/*
 * "Change schedule" from the chat's + menu (owner, 2026-12-10): the very dialog the order was booked with, so it
 * looks the same everywhere, but clock-wise — one hour at a time, 8 AM to 8 PM. The day and hour it opens on are
 * the order's own. Confirm only asks; the backend decides whether it applies at once (staff) or waits for the
 * other side's approval.
 */
export function ScheduleChangeDialog({
  order,
  onConfirm,
  onClose,
}: {
  order: Order;
  onConfirm: (date: string, timeSlot: string) => void;
  onClose: () => void;
}) {
  // A digital order moves its delivery deadline: one date, no hour windows, so none are fetched for it either.
  const isDeadline = isDeadlineOrder(order);
  const hourSlots = useScheduleHourSlots(!isDeadline);
  if (!isDeadline && hourSlots.length === 0) return null;
  // The order was booked with a two-hour window, so only an hour it already matches shows as picked: otherwise the
  // day opens as the order's and the hour is chosen afresh.
  const currentSlot = order.bookingDetail?.timeSlot ?? '';
  return (
    <SchedulePickerDialog
      timeSlots={hourSlots}
      mode={isDeadline ? 'deadline' : 'slot'}
      initialDate={order.bookingDetail?.scheduledDate?.slice(0, 10) ?? ''}
      initialTimeSlot={hourSlots.includes(currentSlot) ? currentSlot : ''}
      onConfirm={(date, timeSlot) => {
        onConfirm(date, timeSlot);
        onClose();
      }}
      onClose={onClose}
    />
  );
}
