import { apiClient } from '@/lib/axios';
import { OnlinePaymentMethod } from '@/services/order-completion.service';
import { AdminEarningsReport, DueList, NewWithdrawal, ProviderEarnings, ProviderLevelProgress, WithdrawalRequest, WithdrawalStatus } from '@/types/provider-earnings.types';

export interface ProviderWalletSummary {
  walletBalance: number;
  /** What the provider owes the platform (commission on cash jobs); 0 when nothing is due. */
  dueAmount: number;
  /** A company employee (Permanent): never blocked for a due. Missing on an older backend. */
  isCompanyEmployee?: boolean;
  /** Cash paid toward the due, still waiting for a counselor (or an admin) to accept. */
  pendingCash?: PendingDueCash[] | null;
}

/** A cash due payment waiting for the order's counselor (or an admin) to accept. */
export interface PendingDueCash {
  id: string;
  amount: number;
  createdAt: string;
  referenceCode: string | null;
}

/** The provider's cash pay card: the most they can send now and who it goes to (null: the admins). */
export interface MyDueCash {
  maxAmount: number;
  receiver: { id: string; name: string | null; role: string } | null;
  pending: PendingDueCash[];
}

/** One cash due payment as staff see it (an order's details, a provider's panel). */
export interface DueCashPayment {
  id: string;
  orderId: string | null;
  referenceCode: string | null;
  amount: number;
  status: 'PENDING' | 'CONFIRMED' | 'REJECTED';
  /** CASH (to a counselor) or BKASH / NAGAD / CARD (online). Older servers leave it out: cash. */
  method?: 'CASH' | 'BKASH' | 'NAGAD' | 'CARD';
  createdAt: string;
  reviewedAt: string | null;
  reviewNote: string | null;
  receiver: { id: string; name: string | null; role: string } | null;
  /** Who pressed accept / reject: the one who took the cash. */
  reviewedBy: { id: string; name: string | null; role: string } | null;
  canDecide: boolean;
}

export const providerWalletService = {
  getSummary: async () => {
    const response = await apiClient.get<ProviderWalletSummary>('/provider-wallet/me');
    return response.data;
  },

  getEarnings: async () => (await apiClient.get<ProviderEarnings>('/provider-wallet/me/earnings')).data,

  getLevel: async () => (await apiClient.get<ProviderLevelProgress>('/provider-leveling/me')).data,

  listWithdrawals: async () => (await apiClient.get<WithdrawalRequest[]>('/provider-wallet/me/withdrawals')).data,

  /** The amount is held out of the wallet at once; an admin pays it or rejects it. */
  requestWithdrawal: async (input: NewWithdrawal) => (await apiClient.post<WithdrawalRequest>('/provider-wallet/me/withdrawals', input)).data,

  cancelWithdrawal: async (id: string) => (await apiClient.post<WithdrawalRequest>(`/provider-wallet/me/withdrawals/${id}/cancel`)).data,

  /** The most they can pay in cash now, who it goes to, and cash payments waiting. */
  getMyDueCash: async () => (await apiClient.get<MyDueCash>('/provider-wallet/me/due-cash')).data,
  /** The provider's pay history: every due payment, cash and online, newest first. */
  getMyDuePayments: async () => (await apiClient.get<DueCashPayment[]>('/provider-wallet/me/due-payments')).data,

  /** Paid this much of the due in cash; it waits for the counselor of their latest cash order to accept. */
  payDueCash: async (amount: number) => (await apiClient.post<MyDueCash>('/provider-wallet/me/pay-due-cash', { amount })).data,

  payDue: async (method: OnlinePaymentMethod) => {
    const response = await apiClient.post<ProviderWalletSummary>('/provider-wallet/me/pay-due', { method });
    return response.data;
  },
};

/* Admin only: every provider's withdrawal requests. The money is sent outside the app, then marked paid here. */
export const adminWithdrawalsService = {
  list: async (status?: WithdrawalStatus) => (await apiClient.get<WithdrawalRequest[]>('/admin/withdrawals', { params: status ? { status } : {} })).data,
  markPaid: async (id: string, transactionRef: string, note?: string) =>
    (await apiClient.post<WithdrawalRequest>(`/admin/withdrawals/${id}/paid`, { transactionRef, ...(note?.trim() ? { note: note.trim() } : {}) })).data,
  reject: async (id: string, reason: string) => (await apiClient.post<WithdrawalRequest>(`/admin/withdrawals/${id}/reject`, { reason })).data,
};

/* Admin only: the platform's commission income and the partner wallets. */
export const adminEarningsService = {
  report: async () => (await apiClient.get<AdminEarningsReport>('/admin/earnings')).data,
};

/* Admin / manager: providers who owe, and reminders to pay (Support chat + live alert). */
export const adminDuesService = {
  list: async () => (await apiClient.get<DueList>('/admin/dues')).data,
  /** No providerIds = everyone who owes. The backend adds the amount after own words. */
  remind: async (input: { providerIds?: string[]; message?: string }) => (await apiClient.post<{ sent: number; skipped: number }>('/admin/dues/remind', input)).data,
};

/* Staff: cash due payments; the order's counselor (or any admin) accepts or rejects them. */
export const adminDueCashService = {
  /** A provider's pay history (cash and online), newest first. */
  listForProvider: async (providerUserId: string) => (await apiClient.get<DueCashPayment[]>(`/admin/due-cash/provider/${providerUserId}`)).data,
  listForOrder: async (orderId: string) => (await apiClient.get<DueCashPayment[]>(`/admin/due-cash/order/${orderId}`)).data,
  decide: async (id: string, isReceived: boolean, note?: string) =>
    (await apiClient.post<{ id: string; status: string; credited: number }>(`/admin/due-cash/${id}/decide`, { isReceived, ...(note?.trim() ? { note: note.trim() } : {}) })).data,
};
