'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { ManualPaymentProof, manualPaymentService } from '@/services/manual-payment.service';
import { adminPendingRequestsKey, adminRequestCountsKey } from './useAdminRequests';

export const myManualPaymentsKey = (orderId?: string) => ['manual-payments-mine', orderId ?? 'all'] as const;

const apiErrorMessage = (error: unknown) => {
  const message = (error as { response?: { data?: { message?: string | string[] } } })?.response?.data?.message;
  return (Array.isArray(message) ? message[0] : message) || 'The payment could not be sent.';
};

/** The company's bKash number. It changes almost never, so it is kept for the session. */
export function useBkashNumber() {
  return useQuery({
    queryKey: ['bkash-number'],
    queryFn: manualPaymentService.bkashNumber,
    staleTime: 10 * 60 * 1000,
  });
}

/** What I have sent and where it stands ("Being checked" until the office answers). */
export function useMyManualPayments(orderId?: string, enabled = true) {
  return useQuery({
    queryKey: myManualPaymentsKey(orderId),
    queryFn: () => manualPaymentService.mine(orderId),
    enabled,
    refetchInterval: 30000,
  });
}

/**
 * Who took the money on this order (owner, 2026-12-12): shown in the order's details to office staff only. Asked
 * for only when the viewer is staff; the API refuses everybody else.
 */
export function useOrderPaymentReceipts(orderId: string, isStaff: boolean) {
  return useQuery({
    queryKey: ['order-payment-receipts', orderId],
    queryFn: () => manualPaymentService.orderReceipts(orderId),
    enabled: isStaff,
    staleTime: 60 * 1000,
  });
}

/** Send the proof of a bKash send money. */
export function useSubmitManualPayment(orderId?: string, onDone?: () => void) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (proof: ManualPaymentProof) => manualPaymentService.submit(proof),
    onSuccess: () => {
      toast.success('The payment details were sent. The office will check and confirm them.');
      void queryClient.invalidateQueries({ queryKey: myManualPaymentsKey(orderId) });
      void queryClient.invalidateQueries({ queryKey: myManualPaymentsKey(undefined) });
      onDone?.();
    },
    onError: (error) => toast.error(apiErrorMessage(error)),
  });
}

/** Office staff: the money was found in the bKash account, or it was not. */
export function useDecideManualPayment(staffId: string | undefined) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, isReceived, reviewNote }: { id: string; isReceived: boolean; reviewNote?: string }) =>
      isReceived ? manualPaymentService.approve(id) : manualPaymentService.reject(id, reviewNote),
    onSuccess: (_result, variables) => {
      toast.success(variables.isReceived ? 'The payment was accepted.' : 'The payment was rejected.');
      void queryClient.invalidateQueries({ queryKey: adminRequestCountsKey(staffId) });
      void queryClient.invalidateQueries({ queryKey: adminPendingRequestsKey(staffId) });
      void queryClient.invalidateQueries({ queryKey: ['admin-orders', staffId] });
    },
    onError: (error) => toast.error(apiErrorMessage(error)),
  });
}
