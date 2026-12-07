'use client';

import { useMemo } from 'react';
import { staffPermissions, StaffPermissions } from '@/lib/roles';
import { useAuthStore } from '@/store/useAuthStore';

/**
 * What the signed-in staff member may do in the workspace (all false for non-staff). Fixed per role; counselors have
 * their fixed set too (owner, 2026-12-07: no more switches).
 */
export function useStaffPermissions(): StaffPermissions {
  const role = useAuthStore((state) => state.activeRole ?? state.user?.role ?? null);
  return useMemo(() => staffPermissions(role), [role]);
}
