'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { translate } from '@/lib/i18n';
import { toast } from 'sonner';
import { orderErrorMessage } from '@/hooks/useOrderPlaceFields';
import { orderDeliveryService } from '@/services/order-delivery.service';
import { Order } from '@/types/order.types';

/** A digital order; everything else is Home & Field, finished on site with no link to hand over. */
export const isDigitalOrder = (order: Pick<Order, 'serviceKind'>) => order.serviceKind === 'DIGITAL';

/** Every list that shows an order's status, so they all follow when a delivery sets the order waiting to be paid. */
const ORDER_LIST_KEYS = ['partner-assigned-orders', 'admin-orders', 'my-orders-drawer', 'my-orders'];

/**
 * Where the delivery card sits: at its newest link. Before the first link it has no moment of its own, so it
 * follows the price card instead of sinking to the bottom under every new message (owner, 2026-12-12).
 */
export const deliveryCardAt = (at: number, priceAt: number) =>
  at < Number.MAX_SAFE_INTEGER ? at : Math.min(priceAt + 2000, Number.MAX_SAFE_INTEGER);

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
      toast.success(translate('The work link was sent'));
      void queryClient.invalidateQueries({ queryKey });
      /*
       * Sending the work asks the client to pay (the order starts waiting for an online payment), so the order
       * itself and every list that shows its status are read again.
       */
      void queryClient.invalidateQueries({ queryKey: ['order', order.id] });
      ORDER_LIST_KEYS.forEach((key) => void queryClient.invalidateQueries({ queryKey: [key] }));
    },
    onError: (error) => toast.error(orderErrorMessage(error, translate('The link could not be sent'))),
  });

  /* The client's "I have the work": it completes the order, so every list that shows its status follows. */
  const accept = useMutation({
    mutationFn: () => orderDeliveryService.accept(order.id),
    onSuccess: () => {
      toast.success(translate('The work is accepted and the order is complete'));
      void queryClient.invalidateQueries({ queryKey });
      void queryClient.invalidateQueries({ queryKey: ['order', order.id] });
      ORDER_LIST_KEYS.forEach((key) => void queryClient.invalidateQueries({ queryKey: [key] }));
    },
    onError: (error) => toast.error(orderErrorMessage(error, translate('The work could not be accepted'))),
  });

  const items = data?.items ?? [];
  return {
    isDigital: isDigitalOrder(order),
    /**
     * Where the card sits in the chat: the moment the work was handed over. Nothing sent yet, and it is an open
     * action, so it waits at the bottom like the price card.
     */
    at: items.length > 0 ? new Date(items[0].createdAt).getTime() : Number.MAX_SAFE_INTEGER,
    isLoading: isEnabled && isLoading,
    items,
    isLocked: data?.isLocked ?? false,
    dueAmount: data?.dueAmount ?? 0,
    canAdd: data?.canAdd ?? false,
    /** Waiting for the client to accept the delivered work (nothing left to pay). */
    isAwaitingAcceptance: data?.isAwaitingAcceptance ?? false,
    canAccept: data?.canAccept ?? false,
    autoAcceptAt: data?.autoAcceptAt ?? null,
    add,
    accept,
  };
}
