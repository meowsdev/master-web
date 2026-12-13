import { RailTab } from '@/types/super-app.types';
import { SupportMemberRole } from '@/types/support-chat.types';

/**
 * Staff's three direct-chat lists. Since 2026-12-07 they are tabs of one Support page (one rail icon), but each keeps
 * its own rail tab value, so the canvas and the rest work as before.
 */
const ROLE_BY_TAB: Partial<Record<RailTab, SupportMemberRole>> = {
  SUPPORT_PARTNERS: 'PARTNER',
  SUPPORT_SPECIALISTS: 'SPECIALIST',
  SUPPORT_CLIENTS: 'CLIENT',
};

const TAB_BY_ROLE: Record<SupportMemberRole, RailTab> = {
  PARTNER: 'SUPPORT_PARTNERS',
  SPECIALIST: 'SUPPORT_SPECIALISTS',
  CLIENT: 'SUPPORT_CLIENTS',
};

export const supportRoleForTab = (tab: RailTab): SupportMemberRole | null => ROLE_BY_TAB[tab] ?? null;

export const supportTabForRole = (role: SupportMemberRole): RailTab => TAB_BY_ROLE[role];

/** The Support page opens on the clients' list (the first tab). */
export const DEFAULT_SUPPORT_TAB: RailTab = 'SUPPORT_CLIENTS';
