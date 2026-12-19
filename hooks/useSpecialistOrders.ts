'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { translate } from '@/lib/i18n';
import { toast } from 'sonner';
import { ordersService } from '@/services/orders.service';
import { Order, OrderStatus } from '@/types/order.types';

/*
 * The key is the partner order list's key on purpose: a specialist works the same order screens as a partner
 * (extra charge, finish work...) and those already refresh this key. A specialist and a partner are never the
 * same signed-in user, and the key carries the user id (AGENTS.md §7), so nothing is shared between them.
 */
const specialistOrdersKey = (userId: string | undefined) => ['partner-assigned-orders', userId];

/**
 * The orders a specialist's partner put them on, and nothing else: the backend answers `GET /orders` for a
 * specialist with exactly those.
 */
export function useSpecialistOrders(userId: string | undefined) {
  return useQuery<Order[]>({
    queryKey: specialistOrdersKey(userId),
    queryFn: () => ordersService.getOrders(),
    enabled: Boolean(userId),
    // The other side's status changes have no socket event, so this clock is the only way they arrive.
    refetchInterval: 20000,
  });
}

/** Moves one job along (for example starts it). The backend decides which changes are allowed. */
export function useSpecialistStatusUpdate(userId: string | undefined, orderId: string | undefined) {
  const queryClient = useQueryClient();
  const mutation = useMutation({
    mutationFn: (status: OrderStatus) => ordersService.updateStatus(orderId!, status),
    onSuccess: (updated) => {
      void queryClient.invalidateQueries({ queryKey: specialistOrdersKey(userId) });
      toast.success(`${translate('Order')} #${updated.referenceCode ?? ''} ${translate('updated')}`);
    },
    onError: (error: unknown) => {
      const message = (error as { response?: { data?: { message?: string | string[] } } })?.response?.data?.message;
      toast.error((Array.isArray(message) ? message[0] : message) ?? translate('Could not update the order'));
    },
  });
  return { updateStatus: (status: OrderStatus) => mutation.mutateAsync(status).then(() => undefined, () => undefined), isUpdating: mutation.isPending };
}
