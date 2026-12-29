import type { ServiceKind } from './catalog.types';
import { Service } from './service.types';

export enum OrderStatus {
  PENDING = 'PENDING',
  ACCEPTED = 'ACCEPTED',
  IN_PROGRESS = 'IN_PROGRESS',
  COMPLETED = 'COMPLETED',
  CANCELLED = 'CANCELLED',
  DISPUTED = 'DISPUTED',
}

export enum PaymentStatus {
  UNPAID = 'UNPAID',
  PARTIAL = 'PARTIAL',
  PAID = 'PAID',
  REFUNDED = 'REFUNDED',
}

export enum PaymentMode {
  CASH = 'CASH',
  BKASH = 'BKASH',
  NAGAD = 'NAGAD',
  CARD = 'CARD',
  BANK = 'BANK',
}

export interface PartnerReview {
  id: string;
  orderId: string;
  partnerId: string;
  clientId: string;
  clientRating: number;
  partnerRating?: number;
  reviewComment?: string;
  continueWithPartner: boolean;
  isPublic: boolean;
  createdAt: string;
  updatedAt: string;
  /** Null while blind: hidden from the partner side until both reviewed or 72 hours passed. */
  publishedAt?: string | null;
}

export interface OrderUserProfile {
  id: string;
  name?: string | null;
  username?: string | null;
  /** Set by the backend instead of the phone number when the user has no username, e.g. +8801*****5678. */
  maskedPhone?: string;
  mobileNumber: string;
  profilePhoto?: string | null;
}

export interface OrderClient {
  id: string;
  userId: string;
  user?: OrderUserProfile;
}

export interface OrderPartner {
  id: string;
  userId: string;
  /** Partner's average rating; 0 until the first review. */
  rating?: string | number;
  companyName?: string | null;
  /** Admin's toggle: this partner's requests and job costs are approved on their own after an hour unanswered. */
  autoApproveRequests?: boolean;
  user?: OrderUserProfile;
}

export interface ServiceRevision {
  id: string;
  orderId: string;
  issueDescription: string;
  attachedImages?: string[];
  revisionStatus: 'REQUESTED' | 'ACCEPTED' | 'REJECTED' | 'COMPLETED';
  warrantyExpiresAt?: string | null;
  /** The partner's / specialist's answer when finishing: why the order came back after completion. */
  completionReason?: string | null;
  /** Was the first job's quality the cause? Null until the revision is finished. */
  wasQualityIssue?: boolean | null;
  completedAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

/**
 * An order's settlement: how it was paid, the bill that was paid, the tip, and whether the client has
 * confirmed it. ONLINE means the partner asked for online payment and the client has not paid yet.
 *
 * These used to arrive as a nested `paymentAndTip` object, because the backend kept them in a table of
 * their own. They are columns of the order now, so they arrive beside its other fields (owner,
 * 2026-12-18). `paymentCreatedAt` is null until the order is settled: that is the check that replaces
 * asking whether `paymentAndTip` was there.
 */
export interface OrderSettlement {
  paymentMode: PaymentMode | 'ONLINE' | null;
  serviceAmountPaid: string | number;
  tipAmount: string | number;
  confirmationStatus: 'PENDING' | 'CONFIRMED' | 'DISPUTED' | 'EXPIRED';
  /** Null until the order has been settled. */
  paymentCreatedAt: string | null;
  paymentUpdatedAt?: string | null;
}

/** Has this order been settled? The old question "is there a paymentAndTip object?". */
export function isSettled(order: {
  paymentCreatedAt?: string | null;
  paymentMode?: PaymentMode | 'ONLINE' | null;
}): boolean {
  return Boolean(order.paymentCreatedAt && order.paymentMode);
}

/** Who is handling an order, as the backend words it for the client. */
export interface OrderAssignee {
  /** "@hamid115", or null while no specialist is assigned. */
  specialist: string | null;
  /** Company name (priority) or "@username" of the partner. */
  partner: string | null;
  /** Specialist first, else the partner. */
  primary: string | null;
  /** "@manik05"; null until a partner accepts. */
  partnerUsername: string | null;
  /** The partner's company name, or their own name without a company; null until accepted. */
  partnerName: string | null;
}

/** Who is coming for an accepted order; null while it is still pending. */
export interface OrderAssignmentCard {
  role: 'SPECIALIST' | 'PARTNER';
  name: string | null;
  photoUrl: string | null;
  workshopAddress: string | null;
  shopName: string | null;
  /** Both people by name, to open their profiles (left out by an older backend). */
  partner?: { userId: string | null; name: string | null } | null;
  specialist?: { userId: string | null; name: string | null } | null;
}

export interface OrderPriceLine {
  label: string;
  unitPrice: number;
  count: number;
  amount: number;
}

export interface OrderBookingDetail {
  subServiceName: string;
  quantity: number;
  description?: string | null;
  addressDetail: string;
  /** Where the work is done; the partner sees them as names next to the address. */
  districtId?: number;
  upazilaId?: number;
  /** YYYY-MM-DD (ISO date from the backend). */
  scheduledDate: string;
  timeSlot: string;
  priceBreakdown: OrderPriceLine[];
}

export type OrderCreator = 'CLIENT' | 'PARTNER' | 'ADMIN';

/** UPCOMING → (ARRIVAL_LATE) → WORKING → (WORK_LATE) → DONE. */
export type TimingPhase = 'UPCOMING' | 'ARRIVAL_LATE' | 'WORKING' | 'WORK_LATE' | 'DONE';

/** Worked out by the backend (order-timing/timing-rules.ts). Times are ISO strings. */
export interface OrderTiming {
  slotStart: string;
  slotEnd: string;
  arriveBy: string;
  arrivedAt: string | null;
  finishBy: string | null;
  workMinutes: number;
  arrivalLateMin: number;
  workLateMin: number;
  isLate: boolean;
  phase: TimingPhase;
  /** Late to arrive for 2 hours or more: an admin should give the order to someone else. */
  needsReassign: boolean;
  canMarkArrived: boolean;
  arrivalDisputedAt: string | null;
  arrivalDisputeConfirmed: boolean | null;
}

export type TimeExtensionKind = 'ARRIVAL' | 'WORK';
export type TimeExtensionStatus = 'PENDING' | 'ACCEPTED' | 'DECLINED' | 'AUTO_ACCEPTED';

/** A partner's / specialist's ask for more time; the client answers, or it is accepted on its own. */
export interface OrderTimeExtension {
  id: string;
  orderId: string;
  kind: TimeExtensionKind;
  minutes: number;
  reason: string;
  status: TimeExtensionStatus;
  requestedByName: string | null;
  respondedAt: string | null;
  autoAcceptAt: string;
  createdAt: string;
}

export type OrderPersonRole = 'CLIENT' | 'PARTNER' | 'SPECIALIST' | 'COUNSELOR' | 'ADMIN';

/**
 * One person on an order, with the id their profile panel opens by. The client, partner and specialist come to
 * everyone; the counselor and an office creator only to staff and to the order's partner / specialist.
 */
export interface OrderPerson {
  userId: string;
  role: OrderPersonRole;
  name: string | null;
  photoUrl: string | null;
}

export interface Order {
  id: string;
  /** Random 6-character code (A-Z, 0-9) the client quotes, e.g. A94K2B. */
  referenceCode: string;
  /**
   * Copied from the service's category when the order was placed and never read again, so a running order keeps
   * its own rules. Missing on older responses: treat that as 'HOME'.
   */
  serviceKind?: ServiceKind;
  completedAt?: string | null;
  /** When a partner first took the order; null while it is pending. */
  acceptedAt?: string | null;
  /** When the partner / specialist pressed "arrived" (also on untimed orders, where `timing` is null). */
  arrivedAt?: string | null;
  assignee?: OrderAssignee;
  assignmentCard?: OrderAssignmentCard | null;
  /** Backend rule: running orders, or a completed one reopened by a revision. */
  isChatOpen?: boolean;
  bookingDetail?: OrderBookingDetail | null;
  partnerId: string;
  clientId: string;
  specialistId?: string | null;
  serviceId: string;
  /** The main service (chat) this order is a tab of. */
  categoryId?: string | null;
  /** A custom order waiting for the client to accept the partner's price. */
  isPricePending?: boolean;
  service?: Service;
  client?: OrderClient;
  partner?: OrderPartner;
  specialist?: OrderPartner;
  originalPrice: string | number;
  adminCommission: string | number;
  /** The partner's commission percent when they got the order (30 = 30%). */
  commissionRate?: string | number;
  additionalPrice: string | number;
  /** Cancelled after the client paid the partner cash: the amount the commission was taken on (null otherwise). */
  cancelPaidAmount?: string | number | null;
  totalPrice: string | number;
  finalPrice?: string | number;
  priceEditCount: number;
  priceChangeCount?: number;
  advancePaid: string | number;
  dueAmount: string | number;
  paymentStatus: PaymentStatus;
  orderStatus: OrderStatus;
  /** Paused by its specialist, partner or an admin; orderStatus stays as it was. Missing on old API responses. */
  isOnHold?: boolean;
  /** Why it is on hold. */
  holdReason?: string | null;
  /** A held order's next follow-up with the client (lib/follow-up.ts): staff, and a running hold's partner / specialist; never the client. */
  followUpAt?: string | null;
  /** Staff only: the running hold's follow-up was set by its partner / specialist (a miss counts against them). */
  followUpByWorker?: boolean;
  /** Placed where no partner serves the area: a held order shown as Unserved until staff assign a partner. */
  unservedAt?: string | null;
  /** A partner's / specialist's hold or cancel waiting for an admin (at most one). Missing on old API responses. */
  statusRequests?: PendingOrderStatusRequest[];
  heldAt?: string | null;
  /** Set when the order went to legal escalation (shown as Hold; replaces the old DISPUTED status). */
  legalEscalatedAt?: string | null;
  /** On time: arrival / work deadlines and lateness. Null for orders not taken yet and orders from before timing. */
  timing?: OrderTiming | null;
  createdAt: string;
  updatedAt: string;
  /** When anyone last did something in the order (a message, a status change, a request...): lists put it on top. */
  lastActivityAt?: string;
  /** Who created the order (a tag on every screen). Orders from before this was recorded are CLIENT. */
  createdByRole?: OrderCreator;
  /** The creator's name for that tag; null on old orders or a deleted account. */
  createdBy?: { name: string | null } | null;
  /** The counselor looking after the order (staff only; the backend leaves it out for everyone else). */
  counselorId?: string | null;
  /** Who is on the order, for the avatar row (header and order card). The backend filters it per viewer. */
  people?: OrderPerson[];
  partnerReview?: PartnerReview | null;
  /** The partner's (or specialist's) rating of the client after completion; null until given. */
  clientRating?: { rating: number; comment?: string | null; createdAt: string; publishedAt?: string | null } | null;
  /**
   * Blind reviews: each side sees the other's review only once both are published (both given, or 72 hours after
   * completion). The backend leaves the other side's unpublished review out; staff get both.
   */
  reviewWindowEndsAt?: string | null;
  /** Set when the reviews were published; no more reviews after it. */
  reviewsPublishedAt?: string | null;
  /** The other side has reviewed (what they said stays hidden until yours is in or the time is up). */
  counterpartReviewed?: boolean;
  paymentMode?: PaymentMode | 'ONLINE' | null;
  serviceAmountPaid?: string | number;
  tipAmount?: string | number;
  confirmationStatus?: 'PENDING' | 'CONFIRMED' | 'DISPUTED' | 'EXPIRED';
  /** Null until the order has been settled (was: no `paymentAndTip` object). */
  paymentCreatedAt?: string | null;
  paymentUpdatedAt?: string | null;
  /** Early payments (before the final settlement), oldest first. */
  advancePayments?: Array<{
    amount: string | number;
    method: string;
    /** The bill and what was still due right after this payment; null on old records. */
    totalAtPayment?: string | number | null;
    dueAfter?: string | number | null;
    createdAt: string;
  }>;
  /**
   * Online payment attempts that did NOT go through (failed, cancelled, or left unfinished), newest last. A
   * payment that did go through is an advance payment above, with its own receipt. These stay in the chat so the
   * client, the partner and the office can see a payment was tried (owner, 2026-12-17).
   */
  gatewayPayments?: Array<{
    tranId: string;
    status: string;
    amount: string | number;
    failReason?: string | null;
    createdAt: string;
  }>;
  /** False while the order is only offered to partners (the partner on it is a stand-in); true once one accepted. */
  isAccepted?: boolean;
  /** Partner only: while a new order is offered to them, when their offer runs out. */
  myOfferExpiresAt?: string | null;
  /** Partner's list: this offer is a running order an admin is moving to them from its late partner. */
  isReassignOffer?: boolean;
  /** Staff only: pending and nobody holds a live offer, so an admin has to send it to a partner. */
  needsAttention?: boolean;
  /** Staff only: how many partners were offered it so far. */
  offerCount?: number;
  /** Staff list: the partner sent the job's costs and an admin has not reviewed them yet. */
  hasPendingExpenseClaim?: boolean;
  /** Completed, not reviewed yet: the tab stays so the payment result and review card show. */
  isReviewPending?: boolean;
  revisions?: ServiceRevision[];
  /** An admin's order for a service not in the catalog; `service` then carries the names the admin typed. */
  isCustomService?: boolean;
  /** False when the client has not verified their number by OTP: online payment is off, cash only. */
  canPayOnline?: boolean;
  /**
   * The client's phone number, sent only to the partner / specialist doing this job and only when the client
   * never verified their number by OTP (owner, 2026-12-10). Null for everyone else and for a verified client.
   */
  clientPhoneForWorker?: string | null;
  /** Last moment a revision may be requested (7-day warranty from completion); null if never completed. */
  revisionDeadline?: string | null;
  /**
   * Digital orders only (owner, 2026-12-29): the free revisions this order was sold with, and how many of them
   * the client has used. Both sides see them. The 7-day warranty is not counted here.
   */
  revisionsAllowed?: number;
  revisionsUsed?: number;
}


/** One change made from an order's status box: who, from what to what, and why. */
export interface OrderStatusLogEntry {
  id: string;
  changedByRole: string;
  changedByName: string | null;
  fromStatus: OrderStatus;
  toStatus: OrderStatus;
  wasOnHold: boolean;
  isOnHold: boolean;
  reason: string;
  /** Set when it was a partner's / specialist's request that an admin approved. */
  approvedByName?: string | null;
  /** Hold / cancel: whether the client had paid (cash) and how much. Null when not asked. */
  clientPaid?: boolean | null;
  clientPaidAmount?: string | number | null;
  createdAt: string;
  /** The viewer made this change: the chat shows it on their side. Missing from an older server. */
  isMine?: boolean;
}

/**
 * A partner's / specialist's ask to hold (onHold), cancel (toStatus CANCELLED) or finish a cash job (toStatus
 * COMPLETED: Work Complete), waiting for an admin.
 */
export interface PendingOrderStatusRequest {
  id: string;
  requestedByRole: string;
  requestedByName: string | null;
  toStatus: OrderStatus | null;
  onHold: boolean;
  reason: string;
  /** Whether the client had paid (cash) and how much; null on requests from before this was asked. */
  clientPaid?: boolean | null;
  clientPaidAmount?: string | number | null;
  /** Cancel: the parts / costs written with the request (a claim for the admin once approved). */
  expenseItems?: Array<{ label: string; amount: number }> | null;
  /** Work Complete only: the bill the job was finished for and the cash tip, as sent. */
  billAmount?: string | number | null;
  tipAmount?: string | number | null;
  /** Hold: when the requester will follow up with the client (goes on the order when approved). Never the client's. */
  followUpAt?: string | null;
  createdAt: string;
}

/** A hold / cancel request with the admin's answer. */
export interface OrderStatusRequestEntry extends PendingOrderStatusRequest {
  state: 'PENDING' | 'APPROVED' | 'REJECTED';
  decidedByName: string | null;
  /** The viewer is the admin who decided it. Missing from an older server. */
  isDecidedByMe?: boolean;
  decisionNote: string | null;
  decidedAt: string | null;
  /** Work Complete: the admin flagged wrong figures (a warning was sent). */
  flaggedWrongInfo?: boolean;
  /** Staff only: how many times the requester was warned for wrong figures so far. */
  requesterWarnings?: number;
}
