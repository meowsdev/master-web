'use client';

import { User } from '@/types/auth.types';
import { isStaffRole } from '@/lib/roles';
import { StaffSidebarHeader } from './admin/AdminProfileHeader';
import { ProviderProfileHeader } from './provider/ProviderProfileHeader';
import { TechnicianProfileHeader } from './technician/TechnicianProfileHeader';
import { CustomerProfileHeader } from './CustomerProfileHeader';

/*
 * The one sidebar header of the person signed in, picked by the role they are using right now (owner, 2026-12-10):
 * staff get the staff header, a provider their own (due + Pay Now), a technician theirs, a customer theirs. Every
 * tab of the middle column uses this, so moving between tabs never changes the header — only what is under it.
 *
 * A tab with its own + button (new order, add a member...) passes it through StaffSidebarHeader itself; this is the
 * plain header for the tabs that have no action of their own.
 */
export function RoleSidebarHeader({ user, role, onStartNewOrder }: { user: User; role?: string | null; onStartNewOrder?: () => void }) {
  const active = role ?? user.role;
  if (isStaffRole(active)) return <StaffSidebarHeader user={user} />;
  if (active === 'PROVIDER') return <ProviderProfileHeader user={user} />;
  if (active === 'TECHNICIAN') return <TechnicianProfileHeader user={user} />;
  return <CustomerProfileHeader user={user} onStartNewOrder={onStartNewOrder ?? (() => {})} />;
}
