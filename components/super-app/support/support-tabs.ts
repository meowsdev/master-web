import { RailTab } from '@/types/super-app.types';
import { SupportMemberRole } from '@/types/support-chat.types';

/**
 * Staff's three direct-chat lists. Since 2026-12-07 they are tabs of one Support page (one rail icon), but each keeps
 * its own rail tab value, so the canvas and the rest work as before.
 */
const ROLE_BY_TAB: Partial<Record<RailTab, SupportMemberRole>> = {
  SUPPORT_PROVIDERS: 'PROVIDER',
  SUPPORT_TECHNICIANS: 'TECHNICIAN',
  SUPPORT_CUSTOMERS: 'CUSTOMER',
};

const TAB_BY_ROLE: Record<SupportMemberRole, RailTab> = {
  PROVIDER: 'SUPPORT_PROVIDERS',
  TECHNICIAN: 'SUPPORT_TECHNICIANS',
  CUSTOMER: 'SUPPORT_CUSTOMERS',
};

export const supportRoleForTab = (tab: RailTab): SupportMemberRole | null => ROLE_BY_TAB[tab] ?? null;

export const supportTabForRole = (role: SupportMemberRole): RailTab => TAB_BY_ROLE[role];

/** The Support page opens on the customers' list (the first tab). */
export const DEFAULT_SUPPORT_TAB: RailTab = 'SUPPORT_CUSTOMERS';
