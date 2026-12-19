'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { translate } from '@/lib/i18n';
import { toast } from 'sonner';
import { OnlinePaymentMethod } from '@/services/order-completion.service';
import { partnerWalletService } from '@/services/partner-wallet.service';

/** The partner's own wallet (what they owe the platform) and paying it off. Scoped by user id. */
export function usePartnerWallet(userId: string | undefined) {
  const queryClient = useQueryClient();
  const key = ['partner-wallet', userId];

  const { data } = useQuery({
    queryKey: key,
    queryFn: partnerWalletService.getSummary,
    enabled: Boolean(userId),
    refetchInterval: 60000,
  });

  const payDue = useMutation({
    mutationFn: (method: OnlinePaymentMethod) => partnerWalletService.payDue(method),
    onSuccess: () => {
      toast.success(translate('Due paid. Thank you!'));
      queryClient.invalidateQueries({ queryKey: key });
      queryClient.invalidateQueries({ queryKey: ['partner-due-payments', userId] });
    },
    onError: (error) => {
      const message = (error as { response?: { data?: { message?: string | string[] } } })?.response?.data?.message;
      toast.error((Array.isArray(message) ? message[0] : message) || translate('Payment could not be completed'));
    },
  });

  // isLoaded: false until the first answer, so callers can wait instead of treating "unknown" as "no due".
  // walletBalance: what the platform owes them (above 0) or they owe it (below 0, the same as dueAmount).
  return {
    dueAmount: data?.dueAmount ?? 0,
    walletBalance: data?.walletBalance ?? 0,
    isLoaded: data !== undefined,
    payDue,
    isCompanyEmployee: data?.isCompanyEmployee === true,
    pendingCash: data?.pendingCash ?? [],
  };
}
