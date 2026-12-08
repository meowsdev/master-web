/** Where an order stands in a counselor's report. */
export type CounselorOrderState = 'COMPLETED' | 'RUNNING' | 'PENDING' | 'HOLD' | 'UNSERVED' | 'CANCELLED';

/**
 * GET /counselor/me/report and GET /admin/order-counselors/:userId/report (backend counselor-report.service.ts).
 * A counselor's income is the platform's commission their orders brought, after the provider's parts / costs.
 */
export interface CounselorReport {
  counselor: { id: string; name: string | null };
  /** "YYYY-MM", or null for all time. */
  month: string | null;
  /** The period chips, newest first. */
  months: string[];
  summary: { income: number; expectedIncome: number; billed: number; costs: number; totalOrders: number };
  orderStates: Record<CounselorOrderState, number>;
  /** What the counselor did themselves. */
  actions: { held: number; cancelled: number; completed: number };
  /** Customers' published reviews on their orders (the provider's / service's). */
  reviews: { positive: number; neutral: number; negative: number; none: number; average: number | null };
  orders: Array<{
    orderId: string;
    referenceCode: string;
    serviceName: string;
    customerName: string | null;
    state: CounselorOrderState;
    createdAt: string;
    doneAt: string | null;
    billed: number;
    costs: number;
    commissionRate: number;
    earned: number;
    expected: number;
    reviewStars: number | null;
  }>;
}
