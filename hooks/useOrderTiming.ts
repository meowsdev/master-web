'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { orderErrorMessage } from '@/hooks/useOrderPlaceFields';
import { orderTimingService } from '@/services/order-timing.service';
import { Order, OrderStatus, TimeExtensionKind } from '@/types/order.types';

/** Every role's order list: each shows the order's timing, so each refreshes after a change. */
const ORDER_LIST_KEYS = ['provider-assigned-orders', 'admin-orders', 'my-orders-drawer'];

/**
 * An order's on-time actions and its requests for more time. While the order runs the requests are checked every
 * 30 seconds, so the customer sees a new request (and the provider the answer) without a reload.
 */
export function useOrderTiming(order: Pick<Order, 'id' | 'orderStatus' | 'timing'>, userId: string | undefined) {
  const queryClient = useQueryClient();
  const isRunning = order.orderStatus === OrderStatus.ACCEPTED || order.orderStatus === OrderStatus.IN_PROGRESS;
  const queryKey = ['order-time-extensions', userId, order.id];
  const { data: extensions = [] } = useQuery({
    queryKey,
    queryFn: () => orderTimingService.getExtensions(order.id),
    enabled: Boolean(userId && order.timing),
    refetchInterval: isRunning ? 30_000 : false,
  });

  const refresh = () => {
    void queryClient.invalidateQueries({ queryKey });
    ORDER_LIST_KEYS.forEach((key) => void queryClient.invalidateQueries({ queryKey: [key] }));
    void queryClient.invalidateQueries({ queryKey: ['order-status-log', order.id] });
  };

  const markArrived = useMutation({
    mutationFn: () => orderTimingService.markArrived(order.id),
    onSuccess: () => {
      toast.success('পৌঁছানো চিহ্নিত হয়েছে, কাজের সময় শুরু');
      refresh();
    },
    onError: (error) => toast.error(orderErrorMessage(error, 'Could not mark arrival')),
  });

  const requestExtension = useMutation({
    mutationFn: (body: { kind: TimeExtensionKind; minutes: number; reason: string }) => orderTimingService.requestExtension(order.id, body),
    onSuccess: () => {
      toast.success('কাস্টমারের কাছে অনুরোধ পাঠানো হয়েছে');
      refresh();
    },
    onError: (error) => toast.error(orderErrorMessage(error, 'Could not send the request')),
  });

  const respond = useMutation({
    mutationFn: ({ id, accept }: { id: string; accept: boolean }) => orderTimingService.respondExtension(id, accept),
    onSuccess: (_result, { accept }) => {
      toast.success(accept ? 'সময় বাড়ানো হয়েছে' : 'অনুরোধ ফিরিয়ে দেওয়া হয়েছে');
      refresh();
    },
    onError: (error) => toast.error(orderErrorMessage(error, 'Could not answer')),
  });

  const disputeArrival = useMutation({
    mutationFn: () => orderTimingService.disputeArrival(order.id),
    onSuccess: () => {
      toast.success('জানানো হয়েছে, Admin বিষয়টি দেখবেন');
      refresh();
    },
    onError: (error) => toast.error(orderErrorMessage(error, 'Could not send')),
  });

  const resolveDispute = useMutation({
    mutationFn: (confirmed: boolean) => orderTimingService.resolveArrivalDispute(order.id, confirmed),
    onSuccess: () => {
      toast.success('সিদ্ধান্ত সেভ হয়েছে');
      refresh();
    },
    onError: (error) => toast.error(orderErrorMessage(error, 'Could not save')),
  });

  return { extensions, markArrived, requestExtension, respond, disputeArrival, resolveDispute };
}
