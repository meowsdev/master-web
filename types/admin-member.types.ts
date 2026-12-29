import { ServiceKind } from './catalog.types';

/** What the admin sees about a partner, specialist or client (GET /admin/members/:id). */
export type MemberStatus = 'ACTIVE' | 'INACTIVE' | 'SUSPENDED' | 'BANNED';
export type ModerationAction = 'RESTRICT' | 'UNRESTRICT' | 'BLOCK' | 'UNBLOCK' | 'BAN' | 'UNBAN';

export interface MemberPerson {
  id: string;
  name: string | null;
  username: string | null;
  mobileNumber: string;
  profilePhoto: string | null;
  status: MemberStatus;
}

export interface MemberSpecialist extends MemberPerson {
  lastLoginAt: string | null;
  /** The specialist profile id (for "remove from this partner"); missing on an older backend. */
  profileId?: string;
}

import { ReceivedReview } from './review.types';

/** One review on a member's profile: who gave it, for which order, and what they said. */
export type MemberReview = ReceivedReview;

export interface PartnerSection {
  /** The partner profile id: what a due reminder is sent against. */
  id: string;
  companyName: string | null;
  /** Home & Field or Digital (docs/digital-service.md). Missing on an older backend. */
  kind?: ServiceKind;
  bio: string | null;
  rating: number;
  level: string;
  experienceYears: number;
  isAvailable: boolean;
  isBlockedForNegative: boolean;
  /** The platform's share of the orders this partner gets from the platform, in percent (10 = 10%): their own or the global one. */
  commissionRate: number;
  /** An admin set this partner's own rate; false = the global rate applies. */
  commissionIsCustom: boolean;
  /** The global rate on platform orders right now. */
  globalCommissionRate: number;
  /** The charge on orders this partner creates themselves (Partner created); null follows the global rule. */
  ownOrderChargeRate: number | null;
  /** The global rule for partner-created orders right now (0 while it is off), shown when ownOrderChargeRate is null. */
  globalOwnOrderChargeRate: number;
  /** Admin's toggle (off by default): hold / cancel requests and job costs unanswered for an hour are approved on their own. */
  autoApproveRequests?: boolean;
  /** A company employee (permanent partner): 100% commission, orders only in their own upazilas. Missing on an older backend. */
  isCompanyEmployee?: boolean;
  /** Admin marked them verified without KYC: they get orders as if verified. */
  isAutoVerified?: boolean;
  /** The partner side's own Block / Ban: SUSPENDED or BANNED = moved to the client side, cannot switch back. */
  partnerStatus?: MemberStatus;
  /** The sub-services they work in, for the admin's skills editor. */
  skillIds?: string[];
  dueAmount: number;
  /** Their wallet: below zero is the due, above it is their own money. Missing on an older backend. */
  walletBalance?: number;
  /** How much they may owe and still accept work, in taka: their own limit or the shared one. */
  dueLimit: number;
  /** false = they follow the limit every partner shares. */
  dueLimitIsCustom: boolean;
  globalDueLimit: number;
  totalCompletedOrders: number;
  kyc: { status: string } | null;
  skillCount: number;
  areas: Array<{ districtId: number; upazilaId: number; name: string | null }>;
  specialists: MemberSpecialist[];
  ordersByStatus: Record<string, number>;
  /** Reviews clients left on this partner's orders. */
  reviews: MemberReview[];
}

export interface SpecialistSection {
  /** What "change partner" is sent against. */
  profileId: string;
  /** The kinds of work they have ticked: Home & Field, Digital or both. Missing on an older backend. */
  kinds?: ServiceKind[];
  lastLoginAt: string | null;
  orderCount: number;
  partner: { profileId: string | null; name: string | null; mobileNumber: string } | null;
  /** Reviews clients left on orders this specialist did. */
  reviews: MemberReview[];
}

export interface ClientOrderRow {
  id: string;
  referenceCode: string;
  orderStatus: string;
  totalPrice: number;
  createdAt: string;
  serviceName: string;
  partnerName: string | null;
}

export interface ClientSection {
  orderCount: number;
  ordersByStatus: Record<string, number>;
  totalSpent: number;
  /** Average rating partners gave this client; 0 before the first one. */
  rating: number;
  /** Ratings partners and specialists gave this client. */
  ratings: MemberReview[];
  recentOrders: ClientOrderRow[];
  services: Array<{ name: string; count: number }>;
}

export interface MemberDetails extends MemberPerson {
  /** The account's own district / upazila (the partner's address area). */
  districtId?: number | null;
  upazilaId?: number | null;
  email: string | null;
  role: 'PARTNER' | 'SPECIALIST' | 'CLIENT';
  isRestricted: boolean;
  /** The number is verified by OTP: the black tick beside the name. */
  isVerified: boolean;
  /** Paid verification: with isVerified the tick turns blue. Missing on an older backend. */
  isPayVerified?: boolean;
  /** Still in the app. false = logged out, so the tick is faded. Missing on an older backend (treated as in). */
  isLoggedIn?: boolean;
  /** Connected right now, so a notification reaches them: blue dot. false = grey. Missing on an older backend (no dot). */
  isOnline?: boolean;
  area: string | null;
  createdAt: string;
  addresses: Array<{ addressText: string; isDefault: boolean }>;
  moderationLog: Array<{ action: ModerationAction; reason: string | null; createdAt: string }>;
  partner?: PartnerSection | null;
  specialist?: SpecialistSection | null;
  client?: ClientSection;
}
