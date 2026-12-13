'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { adminStaffService, AssignableRole, StaffRole } from '@/services/admin-staff.service';

const apiErrorMessage = (error: unknown, fallback: string) => {
  const message = (error as { response?: { data?: { message?: string | string[] } } })?.response?.data?.message;
  return (Array.isArray(message) ? message[0] : message) || fallback;
};

/** Bengali names of the positions, used on every staff screen. */
export const STAFF_ROLE_LABEL: Record<string, string> = {
  ADMIN: 'Admin',
  MANAGER: 'Manager',
  SUPPORT: 'Support',
  HR: 'HR',
  COUNSELOR: 'Counselor',
};

export const GRANTABLE_STAFF_ROLES: StaffRole[] = ['MANAGER', 'SUPPORT', 'HR', 'COUNSELOR'];

/** A position change may also make someone an admin; adding a new number gives a staff position only. */
export const ASSIGNABLE_ROLES: AssignableRole[] = ['ADMIN', ...GRANTABLE_STAFF_ROLES];

/* The Staff screen's data: every office account, and adding / changing one. Keys carry the admin's id (one login, one cache). */
export function useStaffAccounts(adminId: string | undefined) {
  const queryClient = useQueryClient();
  const key = ['admin-staff', adminId];

  const { data: staff = [], isLoading } = useQuery({
    queryKey: key,
    queryFn: adminStaffService.list,
    enabled: Boolean(adminId),
  });

  const create = useMutation({
    mutationFn: adminStaffService.create,
    onSuccess: (created) => {
      toast.success(`${created.name ?? 'The staff member'} was added. They log in with an OTP on this number.`);
      void queryClient.invalidateQueries({ queryKey: key });
    },
    onError: (error) => toast.error(apiErrorMessage(error, 'The staff member could not be added.')),
  });

  const update = useMutation({
    mutationFn: ({ staffId, change }: { staffId: string; change: { role?: AssignableRole; status?: 'ACTIVE' | 'SUSPENDED' } }) => adminStaffService.update(staffId, change),
    onSuccess: () => {
      toast.success('The changes were saved.');
      void queryClient.invalidateQueries({ queryKey: key });
    },
    onError: (error) => toast.error(apiErrorMessage(error, 'The changes could not be saved.')),
  });

  return { staff, isLoading, create, update };
}
