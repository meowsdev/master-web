'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { translate } from '@/lib/i18n';
import { toast } from 'sonner';
import { FinishRevisionRequest, orderCompletionService } from '@/services/order-completion.service';
import { revisionService } from '@/services/revision.service';
import { apiErrorMessage } from '@/lib/api-error';


/** Every order list and order screen, so whoever is looking sees the revision at once. */
const isOrderQuery = (key: readonly unknown[]) => typeof key[0] === 'string' && key[0].includes('order');

/* Sending an order back for revision (client / admin) and finishing it (partner). The backend checks who and when. */
export function useOrderRevision(orderId: string) {
  const queryClient = useQueryClient();
  const refresh = () => queryClient.invalidateQueries({ predicate: (query) => isOrderQuery(query.queryKey) });

  const request = useMutation({
    mutationFn: (issueDescription: string) => revisionService.createRevision({ orderId, issueDescription }),
    onSuccess: () => {
      toast.success(translate('The order was sent for revision. The partner will do the work again.'));
      void refresh();
    },
    onError: (error) => toast.error(apiErrorMessage(error, translate('The revision could not be sent.'))),
  });

  const finish = useMutation({
    mutationFn: (body: FinishRevisionRequest) => orderCompletionService.finishRevision(orderId, body),
    onSuccess: (_result, body) => {
      toast.success(translate(body.paymentMode === 'ONLINE' ? 'A payment request was sent to the client.' : 'The revision is complete.'));
      void refresh();
    },
    onError: (error) => toast.error(apiErrorMessage(error, translate('The revision could not be finished.'))),
  });

  /* Staff agreeing on more rounds for this one order (owner, 2026-12-29). The package option is untouched. */
  const setAllowance = useMutation({
    mutationFn: ({ allowance, reason }: { allowance: number; reason: string }) =>
      revisionService.setAllowance(orderId, allowance, reason),
    onSuccess: () => {
      toast.success(translate('The order now includes more free revisions.'));
      void refresh();
    },
    onError: (error) => toast.error(apiErrorMessage(error, translate('The free revisions could not be changed.'))),
  });

  return { request, finish, setAllowance };
}
