'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { translate } from '@/lib/i18n';
import { toast } from 'sonner';
import { orderErrorMessage } from '@/hooks/useOrderPlaceFields';
import { orderTimingService } from '@/services/order-timing.service';
import { Order, OrderStatus, TimeExtensionKind } from '@/types/order.types';

/** Every role's order list: each shows the order's timing, so each refreshes after a change. */
const ORDER_LIST_KEYS = ['partner-assigned-orders', 'admin-orders', 'my-orders-drawer'];

/**
 * An order's on-time actions and its requests for more time. While the order runs the requests are checked every
 * 30 seconds, so the client sees a new request (and the partner the answer) without a reload.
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
      toast.success(translate('Arrival marked; the work time has started'));
      refresh();
    },
    onError: (error) => toast.error(orderErrorMessage(error, translate('Could not mark arrival'))),
  });

  const requestExtension = useMutation({
    mutationFn: (body: { kind: TimeExtensionKind; minutes: number; reason: string }) => orderTimingService.requestExtension(order.id, body),
    onSuccess: () => {
      toast.success(translate('The request was sent to the client'));
      refresh();
    },
    onError: (error) => toast.error(orderErrorMessage(error, translate('Could not send the request'))),
  });

  const respond = useMutation({
    mutationFn: ({ id, accept }: { id: string; accept: boolean }) => orderTimingService.respondExtension(id, accept),
    onSuccess: (_result, { accept }) => {
      toast.success(translate(accept ? 'The time was extended' : 'The request was declined'));
      refresh();
    },
    onError: (error) => toast.error(orderErrorMessage(error, translate('Could not answer'))),
  });

  const disputeArrival = useMutation({
    mutationFn: () => orderTimingService.disputeArrival(order.id),
    onSuccess: () => {
      toast.success(translate('Reported; an admin will look into it'));
      refresh();
    },
    onError: (error) => toast.error(orderErrorMessage(error, translate('Could not send'))),
  });

  const resolveDispute = useMutation({
    mutationFn: (confirmed: boolean) => orderTimingService.resolveArrivalDispute(order.id, confirmed),
    onSuccess: () => {
      toast.success(translate('The decision was saved'));
      refresh();
    },
    onError: (error) => toast.error(orderErrorMessage(error, translate('Could not save'))),
  });

  return { extensions, markArrived, requestExtension, respond, disputeArrival, resolveDispute };
}
