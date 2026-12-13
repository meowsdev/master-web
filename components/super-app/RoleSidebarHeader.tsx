'use client';

import { User } from '@/types/auth.types';
import { isStaffRole } from '@/lib/roles';
import { StaffSidebarHeader } from './admin/AdminProfileHeader';
import { PartnerProfileHeader } from './partner/PartnerProfileHeader';
import { SpecialistProfileHeader } from './specialist/SpecialistProfileHeader';
import { ClientProfileHeader } from './ClientProfileHeader';

/*
 * The one sidebar header of the person signed in, picked by the role they are using right now (owner, 2026-12-10):
 * staff get the staff header, a partner their own (due + Pay Now), a specialist theirs, a client theirs. Every
 * tab of the middle column uses this, so moving between tabs never changes the header — only what is under it.
 *
 * A tab with its own + button (new order, add a member...) passes it through StaffSidebarHeader itself; this is the
 * plain header for the tabs that have no action of their own.
 */
export function RoleSidebarHeader({ user, role, onStartNewOrder }: { user: User; role?: string | null; onStartNewOrder?: () => void }) {
  const active = role ?? user.role;
  if (isStaffRole(active)) return <StaffSidebarHeader user={user} />;
  if (active === 'PARTNER') return <PartnerProfileHeader user={user} />;
  if (active === 'SPECIALIST') return <SpecialistProfileHeader user={user} />;
  return <ClientProfileHeader user={user} onStartNewOrder={onStartNewOrder ?? (() => {})} />;
}
