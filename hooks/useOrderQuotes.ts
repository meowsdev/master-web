'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { translate } from '@/lib/i18n';
import { toast } from 'sonner';
import { catalogService } from '@/services/catalog.service';
import { payForQuote } from '@/services/digital-checkout.service';
import { orderErrorMessage } from '@/hooks/useOrderPlaceFields';
import { Order } from '@/types/order.types';

/**
 * The prices sent for a custom order, and the client's answer. While the order waits for a price the list is
 * checked every 10 seconds, so a quote the partner sends from the site shows up without a reload.
 */
export function useOrderQuotes(order: Pick<Order, 'id' | 'isPricePending'>, userId: string | undefined) {
  const queryClient = useQueryClient();
  const queryKey = ['order-quotes', userId, order.id];
  const { data: quotes = [] } = useQuery({
    queryKey,
    queryFn: () => catalogService.getQuotes(order.id),
    enabled: Boolean(userId),
    refetchInterval: order.isPricePending ? 10_000 : false,
  });

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey });
    // The order's price and status change with the answer: tabs, the order card and the list follow.
    queryClient.invalidateQueries({ queryKey: ['my-orders-drawer', userId] });
  };

  const accept = useMutation({
    mutationFn: catalogService.acceptQuote,
    onSuccess: () => {
      toast.success(translate('The price was accepted; the work will start'));
      refresh();
    },
    onError: (error) => toast.error(orderErrorMessage(error, translate('Could not accept the price'))),
  });
  /*
   * A digital price is accepted by paying it (owner, 2026-12-29): the browser leaves for the gateway, and the
   * backend accepts the price when the money is confirmed. There is nothing to refresh here -- if the client
   * walks away from the payment, the order is exactly as it was.
   */
  const acceptAndPay = useMutation({
    mutationFn: payForQuote,
    onError: (error) => toast.error(orderErrorMessage(error, translate('Could not start the payment'))),
  });
  const reject = useMutation({
    mutationFn: catalogService.rejectQuote,
    onSuccess: () => {
      toast.info(translate('The price was rejected and the order cancelled. There is no charge.'));
      refresh();
    },
    onError: (error) => toast.error(orderErrorMessage(error, translate('Could not reject the price'))),
  });

  return {
    quotes,
    accept,
    acceptAndPay,
    reject,
    isAnswering: accept.isPending || acceptAndPay.isPending || reject.isPending,
    refresh,
  };
}
