'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { orderErrorMessage } from '@/hooks/useOrderPlaceFields';
import { orderDeliveryService } from '@/services/order-delivery.service';
import { Order } from '@/types/order.types';

/** A digital order; everything else is Home & Field, finished on site with no link to hand over. */
export const isDigitalOrder = (order: Pick<Order, 'serviceKind'>) => order.serviceKind === 'DIGITAL';

/**
 * One digital order's delivered links (owner, 2026-12-12). The backend hides the link itself from the customer
 * until the order is paid, so the card here only shows what it is given. Loaded for digital orders only.
 */
export function useOrderDelivery(order: Pick<Order, 'id' | 'serviceKind'>, userId: string | undefined) {
  const queryClient = useQueryClient();
  const isEnabled = Boolean(userId) && isDigitalOrder(order);
  const queryKey = ['order-deliveries', userId, order.id];
  const { data, isLoading } = useQuery({
    queryKey,
    queryFn: () => orderDeliveryService.list(order.id),
    enabled: isEnabled,
    /*
     * The link opens when the payment is complete, and a manual bKash payment is approved in the office, not in
     * this browser: while the card is locked it asks again every half minute, so it opens on its own.
     */
    refetchInterval: (query) => (query.state.data?.isLocked ? 30_000 : false),
  });

  const add = useMutation({
    mutationFn: (body: { link: string; note?: string }) => orderDeliveryService.add(order.id, body),
    onSuccess: () => {
      toast.success('কাজের লিঙ্ক পাঠানো হয়েছে');
      void queryClient.invalidateQueries({ queryKey });
    },
    onError: (error) => toast.error(orderErrorMessage(error, 'লিঙ্ক পাঠানো যায়নি')),
  });

  return {
    isDigital: isDigitalOrder(order),
    isLoading: isEnabled && isLoading,
    items: data?.items ?? [],
    isLocked: data?.isLocked ?? false,
    dueAmount: data?.dueAmount ?? 0,
    canAdd: data?.canAdd ?? false,
    add,
  };
}
