'use client';

import { useEffect } from 'react';
import { translate } from '@/lib/i18n';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';

/*
 * Coming back from the gateway's payment page (owner, 2026-12-17). The gateway sends the browser back into the
 * chat of the order that was being paid for (?service=…&tab=…), with ?payment=paid|failed|cancelled saying how it
 * went. The answer itself lives in that chat as a card that stays (the receipt, or the failed-attempt card), so
 * all that is left here is to refresh what is on screen and say one short word. Nothing here decides anything:
 * whether the money arrived was settled on the server before this page ever opened.
 */
export function OnlinePaymentReturn() {
  const queryClient = useQueryClient();

  useEffect(() => {
    const url = new URL(window.location.href);
    const ended = url.searchParams.get('payment');
    if (!ended) return;
    // The chat's own address (service, tab) is left alone; only the answer is read, and only once.
    url.searchParams.delete('payment');
    url.searchParams.delete('ref');
    window.history.replaceState(window.history.state, '', url);

    // The order, its due and every list change with a payment.
    void queryClient.invalidateQueries();

    if (ended === 'paid') toast.success(translate('Your payment went through. Thank you!'));
    else if (ended === 'cancelled') toast.info(translate('The payment was cancelled. Nothing was taken.'));
    else toast.error(translate('The payment did not go through. Nothing was taken.'));
  }, [queryClient]);

  return null;
}
