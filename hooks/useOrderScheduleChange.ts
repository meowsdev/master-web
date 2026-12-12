'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { orderErrorMessage } from '@/hooks/useOrderPlaceFields';
import { orderScheduleService } from '@/services/order-schedule.service';
import { Order, OrderStatus } from '@/types/order.types';

/** Every role's order list shows the visit time, so each refreshes once the schedule moves. */
const ORDER_LIST_KEYS = ['provider-assigned-orders', 'admin-orders', 'my-orders-drawer', 'my-orders'];

/** The hour windows the picker offers; loaded once and kept (they never change while the app is open). */
export function useScheduleHourSlots(isEnabled = true) {
  const { data } = useQuery({
    queryKey: ['schedule-hour-slots'],
    queryFn: () => orderScheduleService.options(),
    enabled: isEnabled,
    staleTime: 60 * 60 * 1000,
  });
  return data?.hourSlots ?? [];
}

/**
 * One order's schedule changes and the actions on them: ask for a new day / time, approve or turn one down. While
 * the order runs the list is checked every 30 seconds, so the other side sees a request (and the answer) without a
 * reload.
 */
export function useOrderScheduleChange(order: Pick<Order, 'id' | 'orderStatus'>, userId: string | undefined) {
  const queryClient = useQueryClient();
  const isRunning =
    order.orderStatus === OrderStatus.PENDING ||
    order.orderStatus === OrderStatus.ACCEPTED ||
    order.orderStatus === OrderStatus.IN_PROGRESS;
  const queryKey = ['order-schedule-changes', userId, order.id];
  const { data: changes = [], isLoading } = useQuery({
    queryKey,
    queryFn: () => orderScheduleService.list(order.id),
    enabled: Boolean(userId),
    refetchInterval: isRunning ? 30_000 : false,
  });

  const refresh = () => {
    void queryClient.invalidateQueries({ queryKey });
    ORDER_LIST_KEYS.forEach((key) => void queryClient.invalidateQueries({ queryKey: [key] }));
    void queryClient.invalidateQueries({ queryKey: ['order', order.id] });
  };

  const request = useMutation({
    mutationFn: (body: { scheduledDate: string; timeSlot?: string; reason?: string }) =>
      orderScheduleService.request(order.id, { ...body, ...(body.timeSlot ? {} : { timeSlot: undefined }) }),
    onSuccess: (change) => {
      toast.success(change.state === 'APPROVED' ? 'নতুন শিডিউল চালু হয়েছে' : 'শিডিউল বদলের অনুরোধ পাঠানো হয়েছে');
      refresh();
    },
    onError: (error) => toast.error(orderErrorMessage(error, 'শিডিউল বদলানো যায়নি')),
  });

  const respond = useMutation({
    mutationFn: ({ id, approve, note }: { id: string; approve: boolean; note?: string }) => orderScheduleService.respond(id, { approve, note }),
    onSuccess: (_change, { approve }) => {
      toast.success(approve ? 'নতুন শিডিউল ঠিক হয়েছে' : 'অনুরোধ ফিরিয়ে দেওয়া হয়েছে');
      refresh();
    },
    onError: (error) => toast.error(orderErrorMessage(error, 'উত্তর দেওয়া যায়নি')),
  });

  /** The one still waiting for an answer, if any. */
  const pending = changes.find((change) => change.state === 'PENDING') ?? null;
  return { changes, pending, isLoading, request, respond };
}
