'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { translate } from '@/lib/i18n';
import { toast } from 'sonner';
import { adminWithdrawalsService, partnerWalletService } from '@/services/partner-wallet.service';
import { NewWithdrawal, WithdrawalStatus } from '@/types/partner-earnings.types';

const errorMessage = (error: unknown, fallback: string) => {
  const message = (error as { response?: { data?: { message?: string | string[] } } })?.response?.data?.message;
  return (Array.isArray(message) ? message[0] : message) ?? fallback;
};

/* Keys carry the user id, so a signed-out user's money never reaches the next one. */

/** The partner's own withdrawals: the list, asking for one, taking one back. Each change refreshes the earnings card and the due. */
export function useMyWithdrawals(userId: string) {
  const queryClient = useQueryClient();
  const refresh = () => {
    void queryClient.invalidateQueries({ queryKey: ['partner-withdrawals', userId] });
    void queryClient.invalidateQueries({ queryKey: ['partner-earnings', userId] });
    void queryClient.invalidateQueries({ queryKey: ['partner-wallet', userId] });
  };

  // No clock: an admin paying or rejecting sends `withdrawalUpdated` to this partner (useChatNotifications), and
  // the partner's own request or take-back refreshes it above.
  const list = useQuery({ queryKey: ['partner-withdrawals', userId], queryFn: partnerWalletService.listWithdrawals });

  const request = useMutation({
    mutationFn: (input: NewWithdrawal) => partnerWalletService.requestWithdrawal(input),
    onSuccess: () => {
      refresh();
      toast.success(translate('The withdrawal request was sent'));
    },
    onError: (error) => toast.error(errorMessage(error, translate('The request could not be sent'))),
  });

  const cancel = useMutation({
    mutationFn: (id: string) => partnerWalletService.cancelWithdrawal(id),
    onSuccess: () => {
      refresh();
      toast.success(translate('The request was cancelled and the money is back in the balance'));
    },
    onError: (error) => toast.error(errorMessage(error, translate('It could not be cancelled'))),
  });

  return { list, request, cancel };
}

/** Admin: withdrawal requests by status, and marking one paid or rejected. */
export function useAdminWithdrawals(adminId: string, status?: WithdrawalStatus) {
  const queryClient = useQueryClient();
  const refresh = () => void queryClient.invalidateQueries({ queryKey: ['admin-withdrawals', adminId] });

  const list = useQuery({ queryKey: ['admin-withdrawals', adminId, status ?? 'ALL'], queryFn: () => adminWithdrawalsService.list(status), refetchInterval: 30000 });

  const markPaid = useMutation({
    mutationFn: ({ id, transactionRef, note }: { id: string; transactionRef: string; note?: string }) => adminWithdrawalsService.markPaid(id, transactionRef, note),
    onSuccess: () => {
      refresh();
      toast.success(translate('Marked as paid'));
    },
    onError: (error) => toast.error(errorMessage(error, translate('Could not mark it paid'))),
  });

  const reject = useMutation({
    mutationFn: ({ id, reason }: { id: string; reason: string }) => adminWithdrawalsService.reject(id, reason),
    onSuccess: () => {
      refresh();
      toast.success(translate("Rejected; the money went back to the partner's balance"));
    },
    onError: (error) => toast.error(errorMessage(error, translate('Could not reject it'))),
  });

  return { list, markPaid, reject };
}
