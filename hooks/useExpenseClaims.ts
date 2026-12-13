'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { expenseClaimService } from '@/services/expense-claim.service';
import { ExpenseItem } from '@/types/expense-claim.types';

const apiErrorMessage = (error: unknown, fallback: string) => {
  const message = (error as { response?: { data?: { message?: string | string[] } } })?.response?.data?.message;
  return (Array.isArray(message) ? message[0] : message) || fallback;
};

/**
 * An order's job-cost claims and what can be done with them: the partner / specialist sends,
 * an admin approves (with reviewed amounts) or rejects. Keys carry the user id (one login, one cache).
 */
export function useExpenseClaims(orderId: string, userId: string) {
  const queryClient = useQueryClient();
  const key = ['expense-claims', userId, orderId];

  const { data: claims = [] } = useQuery({
    queryKey: key,
    queryFn: () => expenseClaimService.list(orderId),
    refetchInterval: 10000,
  });

  const { data: status } = useQuery({
    queryKey: [...key, 'status'],
    queryFn: () => expenseClaimService.status(orderId),
    refetchInterval: 10000,
  });

  // The commission (and a cash partner's due) changes on approval, so the order lists and wallet refresh too.
  const refresh = () => {
    void queryClient.invalidateQueries({ queryKey: key });
    void queryClient.invalidateQueries({ predicate: (query) => typeof query.queryKey[0] === 'string' && (query.queryKey[0].includes('order') || query.queryKey[0] === 'partner-wallet') });
  };

  const submit = useMutation({
    mutationFn: (items: ExpenseItem[]) => expenseClaimService.submit(orderId, items),
    onSuccess: (claim) => {
<<<<<<< Updated upstream
      toast.success(claim.status === 'PARTNER_REVIEW' ? 'খরচের হিসাব পার্টনারের কাছে পাঠানো হয়েছে।' : 'খরচের হিসাব এডমিনের কাছে রিভিউয়ের জন্য পাঠানো হয়েছে।');
=======
      toast.success(claim.status === 'PARTNER_REVIEW' ? 'The expense list was sent to the partner.' : 'The expense list was sent to the admin for review.');
>>>>>>> Stashed changes
      refresh();
    },
    onError: (error) => toast.error(apiErrorMessage(error, 'The expenses could not be sent.')),
  });

  const resubmit = useMutation({
    mutationFn: ({ claimId, items }: { claimId: string; items: ExpenseItem[] }) => expenseClaimService.resubmit(claimId, items),
    onSuccess: () => {
<<<<<<< Updated upstream
      toast.success('ঠিক করা খরচ আবার পার্টনারের কাছে পাঠানো হয়েছে।');
=======
      toast.success('The corrected expenses were sent to the partner again.');
>>>>>>> Stashed changes
      refresh();
    },
    onError: (error) => toast.error(apiErrorMessage(error, 'The expenses could not be sent.')),
  });

  const partnerAccept = useMutation({
    mutationFn: ({ claimId, items, note }: { claimId: string; items: ExpenseItem[]; note?: string }) => expenseClaimService.partnerAccept(claimId, items, note),
    onSuccess: () => {
      toast.success('The expenses were accepted and sent to the admin.');
      refresh();
    },
    onError: (error) => toast.error(apiErrorMessage(error, 'It could not be sent.')),
  });

  const partnerReturn = useMutation({
    mutationFn: ({ claimId, note }: { claimId: string; note?: string }) => expenseClaimService.partnerReturn(claimId, note),
    onSuccess: () => {
<<<<<<< Updated upstream
      toast.info('খরচের হিসাব স্পেশালিস্টের কাছে ফেরত পাঠানো হয়েছে।');
=======
      toast.info('The expense list was sent back to the specialist.');
>>>>>>> Stashed changes
      refresh();
    },
    onError: (error) => toast.error(apiErrorMessage(error, 'It could not be sent back.')),
  });

  const approve = useMutation({
    mutationFn: ({ claimId, items, note }: { claimId: string; items: ExpenseItem[]; note?: string }) => expenseClaimService.approve(claimId, items, note),
    onSuccess: () => {
      toast.success('Expenses approved. The commission has been worked out again.');
      refresh();
    },
    onError: (error) => toast.error(apiErrorMessage(error, 'It could not be approved.')),
  });

  const reject = useMutation({
    mutationFn: ({ claimId, note, items }: { claimId: string; note?: string; items?: ExpenseItem[] }) => expenseClaimService.reject(claimId, note, items),
    onSuccess: () => {
<<<<<<< Updated upstream
      toast.info('খরচের হিসাব পার্টনারের কাছে ফেরত পাঠানো হয়েছে।');
=======
      toast.info('The expense list was sent back to the partner.');
>>>>>>> Stashed changes
      refresh();
    },
    onError: (error) => toast.error(apiErrorMessage(error, 'It could not be sent back.')),
  });

  // The backend decides: none waiting, and nothing approved yet or a revision billed extra work since.
  const canSubmit = status?.canSubmit ?? false;
  /** Costs approved by earlier claims (the job's, before a revision's extra work). */
  const approvedCosts = status?.approvedCosts ?? 0;
  return { claims, canSubmit, approvedCosts, submit, resubmit, approve, reject, partnerAccept, partnerReturn };
}
