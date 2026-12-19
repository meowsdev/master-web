'use client';

import { toast } from 'sonner';
import { translate } from '@/lib/i18n';
import { useExtraCharges } from '@/hooks/useExtraCharges';
import { useOrderQuotes } from '@/hooks/useOrderQuotes';
import { invoiceFromOrder, openInvoicePdf } from '@/lib/quotation-pdf';
import { Order, OrderStatus } from '@/types/order.types';

/**
 * The invoice of a completed order, for the + menu of every role (client, partner, specialist, staff). Nothing is
 * saved: each click builds it again from the order as it stands (accepted price, approved Extra Charges, payments),
 * so it can be printed by anyone, any number of times. The lists share their cache with the order's chat cards.
 */
export function useOrderInvoice(order: Order, userId: string) {
  const { quotes } = useOrderQuotes(order, userId);
  const { requests: extraCharges } = useExtraCharges(order.id, userId);

  const canGenerate = order.orderStatus === OrderStatus.COMPLETED;

  // Called straight from the click, so the browser allows the new tab.
  const generate = () => {
    if (!canGenerate) return;
    if (!openInvoicePdf(invoiceFromOrder(order, quotes, extraCharges))) toast.error(translate('Pop-up blocked. Allow pop-ups for this site to download the invoice.'));
  };

  return { canGenerate, generate };
}
