import { apiClient } from '@/lib/axios';
import { ExpenseClaim, ExpenseItem } from '@/types/expense-claim.types';

/** Job costs. Who may do what (partner/specialist sends, admin reviews) is checked by the backend. */
export const expenseClaimService = {
  list: async (orderId: string) => (await apiClient.get<ExpenseClaim[]>(`/orders/${orderId}/expense-claims`)).data,

  /** Costs go once per billing: after the job, and again after a revision billed extra work. */
  status: async (orderId: string) =>
    (await apiClient.get<{ canSubmit: boolean; reason: string | null; approvedCosts: number }>(`/orders/${orderId}/expense-claims/status`)).data,

  submit: async (orderId: string, items: ExpenseItem[]) => (await apiClient.post<ExpenseClaim>(`/orders/${orderId}/expense-claims`, { items })).data,

  approve: async (claimId: string, items: ExpenseItem[], note?: string) =>
    (await apiClient.patch<ExpenseClaim>(`/orders/expense-claims/${claimId}/approve`, { items, note })).data,

  /** Admin: back to the partner, with a note and (optionally) the amounts the admin thinks are right. */
  reject: async (claimId: string, note?: string, items?: ExpenseItem[]) =>
    (await apiClient.patch<ExpenseClaim>(`/orders/expense-claims/${claimId}/reject`, { note, items })).data,

  /** Partner: accept (amounts may change) and pass it to the admin. */
  partnerAccept: async (claimId: string, items: ExpenseItem[], note?: string) =>
    (await apiClient.patch<ExpenseClaim>(`/orders/expense-claims/${claimId}/partner-accept`, { items, note })).data,

  /** Partner: send the specialist's costs back to them. */
  partnerReturn: async (claimId: string, note?: string) =>
    (await apiClient.patch<ExpenseClaim>(`/orders/expense-claims/${claimId}/partner-return`, { note })).data,

  /** Specialist: change the costs the partner sent back and send them to the partner again. */
  resubmit: async (claimId: string, items: ExpenseItem[]) =>
    (await apiClient.patch<ExpenseClaim>(`/orders/expense-claims/${claimId}/resubmit`, { items })).data,
};
