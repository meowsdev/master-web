import { apiClient } from '@/lib/axios';
import { shrinkImageFile } from '@/lib/image-compress';

/** What a hand-made bKash payment is for. ORDER_ADVANCE also covers the customer's Pay Now on a due. */
export type ManualPaymentPurpose = 'ORDER_COMPLETION' | 'ORDER_ADVANCE' | 'PROVIDER_DUE';
export type ManualPaymentStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

export interface ManualPaymentProof {
  purpose: ManualPaymentPurpose;
  orderId?: string;
  amount: number;
  tipAmount?: number;
  senderNumber: string;
  transactionId: string;
  screenshotUrl: string;
  note?: string;
}

/** One payment the signed-in person sent, and where it stands. */
export interface MyManualPayment {
  id: string;
  purpose: ManualPaymentPurpose;
  status: ManualPaymentStatus;
  orderId: string | null;
  amount: number;
  tipAmount: number;
  transactionId: string;
  screenshotUrl: string;
  reviewNote: string | null;
  createdAt: string;
  reviewedAt: string | null;
}

/*
 * bKash Personal "send money", by hand (owner, 2026-12-11). There is no payment gateway yet, so every online
 * payment works like this: the app shows the company's bKash number, the payer sends the money there and gives the
 * TrxID and a screenshot, and the office checks the bKash account and approves it. Only then is the money counted.
 * Cash is untouched and never passes through here.
 */
/** One payment on an order and the staff member who confirmed it (office information). */
export interface PaymentReceipt {
  id: string;
  method: 'ONLINE' | 'CASH';
  amount: number;
  tipAmount: number;
  transactionId: string | null;
  confirmedAt: string | null;
  confirmedBy: { name: string | null; phone: string | null; role: string | null } | null;
}

export const manualPaymentService = {
  /** The company's bKash Personal number, shown wherever someone is about to pay. */
  bkashNumber: async () => (await apiClient.get<{ bkashNumber: string }>('/manual-payments/bkash-number')).data.bkashNumber,

  /** The screenshot of the send money; big pictures are shrunk first, as everywhere else. */
  uploadScreenshot: async (file: File) => {
    const form = new FormData();
    form.append('image', await shrinkImageFile(file, 'payment'));
    return (await apiClient.post<{ url: string }>('/uploads/payment-proof', form, { headers: { 'Content-Type': 'multipart/form-data' } })).data.url;
  },

  /** Send the proof. Nothing is paid until the office approves it. */
  submit: async (proof: ManualPaymentProof) => (await apiClient.post<{ id: string; status: ManualPaymentStatus }>('/manual-payments', proof)).data,

  /** My own payments; with an order id, only that order's. */
  mine: async (orderId?: string) =>
    (await apiClient.get<MyManualPayment[]>('/manual-payments/mine', { params: orderId ? { orderId } : undefined })).data,

  /** Who took the money on this order: office staff only (the API refuses anyone else). */
  orderReceipts: async (orderId: string) =>
    (await apiClient.get<PaymentReceipt[]>(`/manual-payments/order/${orderId}/receipts`)).data,

  /* ---- Office staff ---- */
  approve: async (id: string) => (await apiClient.post(`/admin/manual-payments/${id}/approve`, {})).data,
  reject: async (id: string, reviewNote?: string) => (await apiClient.post(`/admin/manual-payments/${id}/reject`, { reviewNote })).data,
  setBkashNumber: async (bkashNumber: string) => (await apiClient.patch<{ bkashNumber: string }>('/admin/manual-payments/bkash-number', { bkashNumber })).data.bkashNumber,
};
