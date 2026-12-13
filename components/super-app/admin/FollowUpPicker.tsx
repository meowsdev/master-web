'use client';

import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { SchedulePickerDialog } from '@/components/modals/place-order/SchedulePickerDialog';
import { isUnassignedHold } from '@/lib/follow-up';
import { adminOrdersService } from '@/services/admin-orders.service';
import { useBookingTimeSlots } from '@/hooks/useBookingTimeSlots';
import { ordersService } from '@/services/orders.service';
import { Order } from '@/types/order.types';

/** "2026-12-10T04:00:00Z" → its Dhaka day (YYYY-MM-DD), to open the picker on the current follow-up's day. */
const dhakaDay = (iso: string) => new Date(new Date(iso).getTime() + 6 * 60 * 60 * 1000).toISOString().slice(0, 10);

<<<<<<< Updated upstream
/** Every role's order list: each refetches, so its row and the "আজ Nটা ফলো-আপ" count follow at once. */
=======
/** Every role's order list: each refetches, so its row and the "N follow-ups today" count follow at once. */
>>>>>>> Stashed changes
const KEYS_TO_REFRESH = ['admin-orders', 'partner-assigned-orders', 'my-orders-drawer'];

/*
 * Moves a held order's follow-up with the client (the same day / time picker as Tap to Schedule): staff on an
 * Unassigned order, or staff and the order's partner / specialist on a running hold (owner, 2026-12-08).
 */
export function FollowUpPicker({ order, onClose }: { order: Order; onClose: () => void }) {
  const queryClient = useQueryClient();
  // Staff only, so the hour windows (owner, 2026-12-12).
  const timeSlots = useBookingTimeSlots();
  const [isSaving, setIsSaving] = useState(false);

  const save = async (date: string, slot: string) => {
    if (isSaving) return;
    setIsSaving(true);
    try {
      if (isUnassignedHold(order)) await adminOrdersService.setFollowUp(order.id, date, slot);
      else await ordersService.setHoldFollowUp(order.id, date, slot);
      await Promise.all(KEYS_TO_REFRESH.map((key) => queryClient.invalidateQueries({ queryKey: [key] })));
      toast.success('The follow-up time was changed');
      onClose();
    } catch (error) {
      const message = (error as { response?: { data?: { message?: string | string[] } } })?.response?.data?.message;
      toast.error((Array.isArray(message) ? message[0] : message) ?? 'The follow-up time could not be changed');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <SchedulePickerDialog
      timeSlots={timeSlots}
      initialDate={order.followUpAt ? dhakaDay(order.followUpAt) : ''}
      initialTimeSlot=""
      onClose={onClose}
      onConfirm={(date, slot) => void save(date, slot)}
    />
  );
}
