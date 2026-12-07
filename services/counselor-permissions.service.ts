import { apiClient } from '@/lib/axios';
import type { CounselorPermissions } from '@/lib/roles';

/** The admin's switches for what counselors may do (backend: admin/counselor-permissions). */
export const counselorPermissionsService = {
  /** ADMIN, or a counselor reading their own. */
  get: async () => (await apiClient.get<CounselorPermissions>('/admin/counselor-permissions')).data,
  /** ADMIN: only the switches sent change. */
  update: async (changes: CounselorPermissions) => (await apiClient.put<CounselorPermissions>('/admin/counselor-permissions', changes)).data,
};
