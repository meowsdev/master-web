'use client';

import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { SchedulePickerDialog } from '@/components/modals/place-order/SchedulePickerDialog';
import { adminOrdersService } from '@/services/admin-orders.service';
import { orderPlacementService } from '@/services/order-placement.service';

/** "2026-12-10T04:00:00Z" → its Dhaka day (YYYY-MM-DD), to open the picker on the current follow-up's day. */
const dhakaDay = (iso: string) => new Date(new Date(iso).getTime() + 6 * 60 * 60 * 1000).toISOString().slice(0, 10);

/*
 * Staff move an Unassigned order's follow-up with the customer (the same day / time picker as Tap to Schedule).
 * The order list refetches, so its row and the "আজ Nটা ফলো-আপ" count follow at once.
 */
export function FollowUpPicker({ orderId, adminId, followUpAt, onClose }: { orderId: string; adminId: string; followUpAt?: string | null; onClose: () => void }) {
  const queryClient = useQueryClient();
  const { data: catalog } = useQuery({ queryKey: ['order-catalog'], queryFn: orderPlacementService.getCatalog, staleTime: 60_000 });
  const [isSaving, setIsSaving] = useState(false);

  const save = async (date: string, slot: string) => {
    if (isSaving) return;
    setIsSaving(true);
    try {
      await adminOrdersService.setFollowUp(orderId, date, slot);
      await queryClient.invalidateQueries({ queryKey: ['admin-orders', adminId] });
      toast.success('ফলো-আপের সময় বদলানো হয়েছে');
      onClose();
    } catch (error) {
      const message = (error as { response?: { data?: { message?: string | string[] } } })?.response?.data?.message;
      toast.error((Array.isArray(message) ? message[0] : message) ?? 'ফলো-আপের সময় বদলানো যায়নি');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <SchedulePickerDialog
      timeSlots={catalog?.timeSlots ?? []}
      initialDate={followUpAt ? dhakaDay(followUpAt) : ''}
      initialTimeSlot=""
      onClose={onClose}
      onConfirm={(date, slot) => void save(date, slot)}
    />
  );
}
