import { SupportDirectoryEntry } from '@/types/support-chat.types';

type StatusFields = Pick<SupportDirectoryEntry, 'status' | 'isRestricted' | 'kycStatus'>;

/** The filter chips under the search box, in the order staff look for trouble. "All" is added by the shared list top. */
export const MEMBER_STATUS_FILTERS = ['Active', 'Restricted', 'Blocked', 'Banned'] as const;

/** The partners list leads with verification: requests waiting for an admin, then everyone not verified yet. */
export const KYC_REQUEST_FILTER = 'Verification request';
export const UNVERIFIED_FILTER = 'Unverified';
/** Partners' last chip (admin / manager with dues access): who owes the platform. Not a member status. */
export const DUE_FILTER = 'Due';
/** Partners whose wallet is below zero, so the system stopped sending them new orders (staff with dues access). */
<<<<<<< Updated upstream
export const ORDER_BLOCKED_FILTER = 'অর্ডার বন্ধ';
/** Partners' level chips (staff who may see levels; owner, 2026-12-07), in level order. */
export const LEVEL_FILTERS = { LEVEL_0: 'নিউ সেলার', LEVEL_1: 'লেভেল ১', LEVEL_2: 'লেভেল ২', TOP_RATED: 'টপ রেটেড' } as const;
=======
export const ORDER_BLOCKED_FILTER = 'Orders blocked';
/** Partners' level chips (staff who may see levels; owner, 2026-12-07), in level order. */
export const LEVEL_FILTERS = { LEVEL_0: 'New seller', LEVEL_1: 'Level 1', LEVEL_2: 'Level 2', TOP_RATED: 'Top rated' } as const;
>>>>>>> Stashed changes
export const PARTNER_STATUS_FILTERS = [KYC_REQUEST_FILTER, UNVERIFIED_FILTER, ...MEMBER_STATUS_FILTERS] as const;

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
    case 'Active':
      return member.status === 'ACTIVE' && !member.isRestricted;
    case 'Restricted':
      return member.isRestricted;
    case 'Blocked':
      return member.status === 'SUSPENDED';
    case 'Banned':
      return member.status === 'BANNED';
    default:
      return true;
  }
}
