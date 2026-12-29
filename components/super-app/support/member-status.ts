import { SupportDirectoryEntry } from '@/types/support-chat.types';

type StatusFields = Pick<
  SupportDirectoryEntry,
  'status' | 'isRestricted' | 'kycStatus' | 'isVerified' | 'isLoggedIn' | 'isOnline' | 'kind' | 'kinds'
>;

/** The filter chips under the search box, in the order staff look for trouble. "All" is added by the shared list top. */
export const MEMBER_STATUS_FILTERS = ['Active', 'Restricted', 'Blocked', 'Banned'] as const;

/** The partners list leads with verification: requests waiting for an admin, then everyone not verified yet. */
export const KYC_REQUEST_FILTER = 'Verification request';
export const UNVERIFIED_FILTER = 'Unverified';
/** Partners' last chip (admin / manager with dues access): who owes the platform. Not a member status. */
export const DUE_FILTER = 'Due';
/** Partners whose wallet is below zero, so the system stopped sending them new orders (staff with dues access). */
export const ORDER_BLOCKED_FILTER = 'Orders blocked';
/** Partners' level chips (staff who may see levels; owner, 2026-12-07), in level order. */
export const LEVEL_FILTERS = { LEVEL_0: 'New seller', LEVEL_1: 'Level 1', LEVEL_2: 'Level 2', TOP_RATED: 'Top rated' } as const;
export const PARTNER_STATUS_FILTERS = [KYC_REQUEST_FILTER, UNVERIFIED_FILTER, ...MEMBER_STATUS_FILTERS] as const;

/*
 * Who can be reached, and who proved their number (owner, 2026-12-19). On every list: clients, partners and
 * specialists alike. Two different questions, deliberately not merged (the same pair the broadcast asks):
 *  - Online / Offline: is an app or page open with working data this minute? A notification arrives at once.
 *  - Logged out: is there no session left at all? Then nothing reaches them but an SMS.
 * "OTP verified" is a third question again: did they ever prove the number, whatever they are doing now.
 *
 * A person an older backend says nothing about matches neither side of a pair, rather than being guessed into
 * one: a wrong "Offline" would have staff sending an SMS to someone sitting in the app.
 */
export const OTP_VERIFIED_FILTER = 'OTP verified';
export const OTP_MISSING_FILTER = 'OTP not verified';
export const PRESENCE_FILTERS = [OTP_VERIFIED_FILTER, OTP_MISSING_FILTER, 'Online', 'Offline', 'Logged out'] as const;

/*
 * Home & Field or Digital (owner, 2026-12-29), the partners' and specialists' own dropdown beside the search.
 * On the partners list it is the partner's own kind; on the specialists list it is the kind of work they have
 * ticked, so a specialist who does both is in either. Somebody whose kind is not known (an older backend, or
 * nothing ticked yet) is in neither, never guessed.
 */
export type KindFilterValue = 'ALL' | 'HOME' | 'DIGITAL';

export const matchesKind = (member: StatusFields, kind: KindFilterValue) =>
  kind === 'ALL' || member.kind === kind || (member.kinds?.includes(kind) ?? false);

/**
 * The one status word shown beside a name, in the same style as an order's status (Complete, Pending...).
 * The heaviest state wins; a restriction on top of a block or ban is added after it, so nothing is hidden.
 */
export function memberStatusLabel({ status, isRestricted, kycStatus }: StatusFields): { text: string; className: string } {
  // A request waiting for an admin is what staff must act on, so it shows unless the person is blocked or banned.
  if (kycStatus === 'REQUEST' && status !== 'BANNED' && status !== 'SUSPENDED') return { text: 'Verification request', className: 'text-[#b7791f]' };
  if (status === 'BANNED') return { text: isRestricted ? 'Banned · Restricted' : 'Banned', className: 'text-[#d64545]' };
  if (status === 'SUSPENDED') return { text: isRestricted ? 'Blocked · Restricted' : 'Blocked', className: 'text-[#d64545]' };
  if (status === 'INACTIVE') return { text: isRestricted ? 'Inactive · Restricted' : 'Inactive', className: 'text-muted' };
  if (isRestricted) return { text: 'Restricted', className: 'text-[#b7791f]' };
  return { text: 'Active', className: 'text-primary' };
}

/** Which chip a person belongs to. Restricted also matches a blocked or banned person who is restricted too. */
export function matchesMemberFilter(member: StatusFields, chip: string): boolean {
  switch (chip) {
    case KYC_REQUEST_FILTER:
      return member.kycStatus === 'REQUEST';
    case UNVERIFIED_FILTER:
      return member.kycStatus !== undefined && member.kycStatus !== 'APPROVED';
    /*
     * Active means usable right now (owner, 2026-12-19): the account is open, staff have not restricted it, and
     * the person has not logged out. Someone who left the app is in "Logged out", not here, so "Active" answers
     * the question staff actually ask — who can I reach. A row an older backend says nothing about counts as
     * still in, the same way the faded tick does, rather than quietly emptying the list.
     */
    case 'Active':
      return member.status === 'ACTIVE' && !member.isRestricted && member.isLoggedIn !== false;
    case 'Restricted':
      return member.isRestricted;
    case 'Blocked':
      return member.status === 'SUSPENDED';
    case 'Banned':
      return member.status === 'BANNED';
    case OTP_VERIFIED_FILTER:
      return member.isVerified === true;
    case OTP_MISSING_FILTER:
      return member.isVerified === false;
    case 'Online':
      return member.isOnline === true;
    case 'Offline':
      return member.isOnline === false;
    case 'Logged out':
      return member.isLoggedIn === false;
    default:
      return true;
  }
}
