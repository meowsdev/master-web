export interface ExpenseItem {
  label: string;
  amount: number;
}

/**
 * Where a claim is now:
 * PARTNER_REVIEW: with the partner (a specialist sent it, or an admin sent it back);
 * RETURNED_TO_SPECIALIST: the partner sent it back to the specialist to fix;
 * PENDING: with the admin; APPROVED: done, taken out of the commission.
 * REJECTED: only claims from before this flow (a rejection used to end the claim).
 */
export type ExpenseClaimStatus = 'PENDING' | 'APPROVED' | 'REJECTED' | 'PARTNER_REVIEW' | 'RETURNED_TO_SPECIALIST';

/** One step of the claim's journey: who did what, with the amounts at that moment. */
export interface ExpenseClaimStep {
  action: 'SUBMITTED' | 'RESUBMITTED' | 'PARTNER_ACCEPTED' | 'PARTNER_RETURNED' | 'ADMIN_RETURNED' | 'ADMIN_APPROVED';
  byRole: 'SPECIALIST' | 'PARTNER' | 'ADMIN';
  /** Who did it; empty when approved on its own (the partner's auto-approval, after an hour). */
  byId?: string;
  items: ExpenseItem[];
  total: number;
  note: string | null;
  at: string;
}

/** Parts and costs of a finished job: specialist → partner → admin, and back when someone wants a change. */
export interface ExpenseClaim {
  id: string;
  orderId: string;
  /** The amounts as they stand now (the last person to change them). */
  items: ExpenseItem[];
  claimedTotal: string | number;
  /** Sent by the specialist: it goes to the partner first, who may send it back to them. */
  isFromSpecialist?: boolean;
  /** Every step so far, oldest first. Empty on older claims. */
  history?: ExpenseClaimStep[];
  /** The partner's last note (to the specialist, or to the admin). */
  partnerNote?: string | null;
  /** The admin's reviewed amounts; set once approved. */
  approvedItems?: ExpenseItem[] | null;
  approvedTotal?: string | number | null;
  status: ExpenseClaimStatus;
  /** The admin's last note (when sending it back, or approving). */
  reviewNote?: string | null;
  reviewedAt?: string | null;
  /** The order's commission before and after the approval. */
  commissionBefore?: string | number | null;
  commissionAfter?: string | number | null;
  createdAt: string;
}
