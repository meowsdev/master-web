import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { orderCompletionService, OnlinePaymentMethod } from '@/services/order-completion.service';

/**
 * Not in use since 2026-12-11: the client pays by bKash send money, checked by the office (useManualPayment).
 * Kept for the day a real payment gateway is plugged in.
 * The client's online payment. Success refetches the order, which is then COMPLETED.
 */
export function useOrderPayment(orderId: string, userId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ method, tipAmount }: { method: OnlinePaymentMethod; tipAmount: number }) =>
      orderCompletionService.payOnline(orderId, method, tipAmount),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['my-orders-drawer', userId] }),
    onError: (error) => {
      const message = (error as { response?: { data?: { message?: string | string[] } } })?.response?.data?.message;
      toast.error((Array.isArray(message) ? message[0] : message) || 'Payment could not be completed');
    },
  });
}

/**
 * "Nothing left to pay": the client confirms an order whose bill is already settled.
 *
 * A client who paid the whole bill in advance still gets the completion card, with "Accept & Pay- ৳0" on it.
 * There is nothing to send — a bKash send money is at least ৳1 — so that button used to open a form the
 * client could never finish, and the order sat Active for ever. Here it simply confirms: the backend settles
 * the order through the very path a payment would have taken, and charges nothing.
 *
 * Only for a zero total. With a tip, or any money due, the bKash card is still the way.
 */
export function useSettleWithNothingDue(orderId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => orderCompletionService.payOnline(orderId, 'BKASH', 0),
    onSuccess: () => {
<<<<<<< Updated upstream
      toast.success('অর্ডারটি সম্পন্ন হয়েছে।');
=======
      toast.success('The order is complete.');
>>>>>>> Stashed changes
      void queryClient.invalidateQueries({ queryKey: ['my-orders'] });
      void queryClient.invalidateQueries({ queryKey: ['my-orders-drawer'] });
      void queryClient.invalidateQueries({ queryKey: ['admin-orders'] });
    },
    onError: (error) => {
      const message = (error as { response?: { data?: { message?: string | string[] } } })?.response?.data?.message;
<<<<<<< Updated upstream
      toast.error((Array.isArray(message) ? message[0] : message) || 'অর্ডারটি সম্পন্ন করা যায়নি');
=======
      toast.error((Array.isArray(message) ? message[0] : message) || 'The order could not be completed');
>>>>>>> Stashed changes
    },
  });
}
