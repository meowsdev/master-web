import { apiClient } from '@/lib/axios';
import { OnlinePaymentMethod } from '@/services/order-completion.service';
import { AdminEarningsReport, DueList, NewWithdrawal, PartnerEarnings, PartnerLevelProgress, WithdrawalRequest, WithdrawalStatus } from '@/types/partner-earnings.types';

export interface PartnerWalletSummary {
  walletBalance: number;
  /** What the partner owes the platform (commission on cash jobs); 0 when nothing is due. */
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

/** The partner's cash pay card: the most they can send now and who it goes to (null: the admins). */
export interface MyDueCash {
  maxAmount: number;
  receiver: { id: string; name: string | null; role: string } | null;
  pending: PendingDueCash[];
}

/** One cash due payment as staff see it (an order's details, a partner's panel). */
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

export const partnerWalletService = {
  getSummary: async () => {
    const response = await apiClient.get<PartnerWalletSummary>('/partner-wallet/me');
    return response.data;
  },

  getEarnings: async () => (await apiClient.get<PartnerEarnings>('/partner-wallet/me/earnings')).data,

  getLevel: async () => (await apiClient.get<PartnerLevelProgress>('/partner-leveling/me')).data,

  listWithdrawals: async () => (await apiClient.get<WithdrawalRequest[]>('/partner-wallet/me/withdrawals')).data,

  /** The amount is held out of the wallet at once; an admin pays it or rejects it. */
  requestWithdrawal: async (input: NewWithdrawal) => (await apiClient.post<WithdrawalRequest>('/partner-wallet/me/withdrawals', input)).data,

  cancelWithdrawal: async (id: string) => (await apiClient.post<WithdrawalRequest>(`/partner-wallet/me/withdrawals/${id}/cancel`)).data,

  /** The most they can pay in cash now, who it goes to, and cash payments waiting. */
  getMyDueCash: async () => (await apiClient.get<MyDueCash>('/partner-wallet/me/due-cash')).data,
  /** The partner's pay history: every due payment, cash and online, newest first. */
  getMyDuePayments: async () => (await apiClient.get<DueCashPayment[]>('/partner-wallet/me/due-payments')).data,

  /** Paid this much of the due in cash; it waits for the counselor of their latest cash order to accept. */
  payDueCash: async (amount: number) => (await apiClient.post<MyDueCash>('/partner-wallet/me/pay-due-cash', { amount })).data,

  payDue: async (method: OnlinePaymentMethod) => {
    const response = await apiClient.post<PartnerWalletSummary>('/partner-wallet/me/pay-due', { method });
    return response.data;
  },
};

/* Admin only: every partner's withdrawal requests. The money is sent outside the app, then marked paid here. */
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

/* Admin / manager: partners who owe, and reminders to pay (Support chat + live alert). */
export const adminDuesService = {
  list: async () => (await apiClient.get<DueList>('/admin/dues')).data,
  /** No partnerIds = everyone who owes. The backend adds the amount after own words. */
  remind: async (input: { partnerIds?: string[]; message?: string }) => (await apiClient.post<{ sent: number; skipped: number }>('/admin/dues/remind', input)).data,
};

/* Staff: cash due payments; the order's counselor (or any admin) accepts or rejects them. */
export const adminDueCashService = {
  /** A partner's pay history (cash and online), newest first. */
  listForPartner: async (partnerUserId: string) => (await apiClient.get<DueCashPayment[]>(`/admin/due-cash/partner/${partnerUserId}`)).data,
  listForOrder: async (orderId: string) => (await apiClient.get<DueCashPayment[]>(`/admin/due-cash/order/${orderId}`)).data,
  decide: async (id: string, isReceived: boolean, note?: string) =>
    (await apiClient.post<{ id: string; status: string; credited: number }>(`/admin/due-cash/${id}/decide`, { isReceived, ...(note?.trim() ? { note: note.trim() } : {}) })).data,
};
