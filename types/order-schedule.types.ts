/** Whose approval a schedule change waits for; null when it was applied at once (staff). */
export type ScheduleApproverSide = 'CUSTOMER' | 'PROVIDER' | null;

export type ScheduleChangeState = 'PENDING' | 'APPROVED' | 'REJECTED';

/**
 * One change of an order's visit day / time (owner, 2026-12-10): who asked, from when to when, and how it was
 * answered. The customer's change waits for the provider and the provider's for the customer; staff change it at
 * once; unanswered for three hours it stands.
 */
export interface OrderScheduleChange {
  id: string;
  requestedByRole: string;
  requestedByName: string | null;
  /** YYYY-MM-DD, the Dhaka calendar day. */
  fromDate: string;
  fromSlot: string;
  toDate: string;
  toSlot: string;
  reason: string | null;
  approverSide: ScheduleApproverSide;
  state: ScheduleChangeState;
  /** When it is approved on its own, while it still waits. */
  autoApproveAt: string | null;
  isAutoApproved: boolean;
  decidedByName: string | null;
  decisionNote: string | null;
  decidedAt: string | null;
  createdAt: string;
  /** This viewer asked for it. */
  isMine: boolean;
  /** This viewer is the one it waits for (or staff): they see হ্যাঁ / না. */
  canAnswer: boolean;
}
