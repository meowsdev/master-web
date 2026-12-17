import { formatTaka } from '@/components/modals/place-order/format-taka';

/**
 * A partner's money as staff read it, in one place for the partners list and the details panel (owner, 2026-12-17).
 * The wallet below zero is what they owe the platform (commission on their cash jobs); above zero it is their own.
 */
export function partnerBalanceLabel(walletBalance: number): { text: string; dueAmount: number; className: string } {
  const dueAmount = walletBalance < 0 ? -walletBalance : 0;
  return {
    text: dueAmount > 0 ? `Due ${formatTaka(dueAmount)}` : formatTaka(walletBalance),
    dueAmount,
    className: dueAmount > 0 ? 'text-[#d64545]' : 'text-ink',
  };
}

/**
 * The reminder staff see before they send it, in the same words the backend writes by itself
 * (master-backend due-reminder.service.ts, defaultDueMessage). Sent unchanged, the backend writes its own copy;
 * edited, the backend adds the amount under the staff member's words.
 */
export const defaultDueMessage = (dueAmount: number) =>
  `Your platform due is ${formatTaka(dueAmount)}. The platform is owed this as commission on the jobs you took in cash. ` +
  'Tap "Pay Now" at the top of the app and pay with bKash, Nagad or a card. Until the due is paid you cannot take new orders.';
