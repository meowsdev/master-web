'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { FinishRevisionRequest, orderCompletionService } from '@/services/order-completion.service';
import { revisionService } from '@/services/revision.service';

const apiErrorMessage = (error: unknown, fallback: string) => {
  const message = (error as { response?: { data?: { message?: string | string[] } } })?.response?.data?.message;
  return (Array.isArray(message) ? message[0] : message) || fallback;
};

/** Every order list and order screen, so whoever is looking sees the revision at once. */
const isOrderQuery = (key: readonly unknown[]) => typeof key[0] === 'string' && key[0].includes('order');

/* Sending an order back for revision (client / admin) and finishing it (partner). The backend checks who and when. */
export function useOrderRevision(orderId: string) {
  const queryClient = useQueryClient();
  const refresh = () => queryClient.invalidateQueries({ predicate: (query) => isOrderQuery(query.queryKey) });

  const request = useMutation({
    mutationFn: (issueDescription: string) => revisionService.createRevision({ orderId, issueDescription }),
    onSuccess: () => {
<<<<<<< Updated upstream
      toast.success('অর্ডারটি রিভিশনে পাঠানো হয়েছে। পার্টনার আবার কাজটি করবেন।');
=======
      toast.success('The order was sent for revision. The partner will do the work again.');
>>>>>>> Stashed changes
      void refresh();
    },
    onError: (error) => toast.error(apiErrorMessage(error, 'The revision could not be sent.')),
  });

  const finish = useMutation({
    mutationFn: (body: FinishRevisionRequest) => orderCompletionService.finishRevision(orderId, body),
    onSuccess: (_result, body) => {
<<<<<<< Updated upstream
      toast.success(body.paymentMode === 'ONLINE' ? 'ক্লায়েন্টের কাছে পেমেন্ট রিকোয়েস্ট পাঠানো হয়েছে।' : 'রিভিশন সম্পন্ন হয়েছে।');
=======
      toast.success(body.paymentMode === 'ONLINE' ? 'A payment request was sent to the client.' : 'The revision is complete.');
>>>>>>> Stashed changes
      void refresh();
    },
    onError: (error) => toast.error(apiErrorMessage(error, 'The revision could not be finished.')),
  });

  return { request, finish };
}
