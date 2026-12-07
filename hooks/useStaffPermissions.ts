'use client';

import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { staffPermissions, StaffPermissions } from '@/lib/roles';
import { counselorPermissionsService } from '@/services/counselor-permissions.service';
import { useAuthStore } from '@/store/useAuthStore';

export const counselorPermissionsKey = (userId: string | undefined) => ['counselor-permissions', userId];

/**
 * What the signed-in staff member may do in the workspace (all false for non-staff). A counselor's come from the
 * admin's switches: read on sign-in and again every minute and on return to the tab, so a change shows soon.
 */
export function useStaffPermissions(): StaffPermissions {
  const role = useAuthStore((state) => state.activeRole ?? state.user?.role ?? null);
  const userId = useAuthStore((state) => state.user?.id);
  const isCounselor = role === 'COUNSELOR';
  const { data: counselor } = useQuery({
    queryKey: counselorPermissionsKey(userId),
    queryFn: counselorPermissionsService.get,
    enabled: isCounselor && Boolean(userId),
    staleTime: 30_000,
    refetchInterval: 60_000,
    refetchOnWindowFocus: true,
  });
  return useMemo(() => staffPermissions(role, isCounselor ? counselor : undefined), [role, isCounselor, counselor]);
}
