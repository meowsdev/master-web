import { apiClient } from '@/lib/axios';
import { MemberDetails, ModerationAction } from '@/types/admin-member.types';

/* Staff-only. The backend refuses everyone else and decides what each action is allowed to do. */
export interface NewMemberInput {
  mobileNumber: string;
  name?: string;
  companyName?: string;
  districtId?: number;
  upazilaId?: number;
  /** Home address; the backend saves it as their default one. Asked for when adding a customer. */
  address?: string;
}

export const adminMembersService = {
  /** Adds a provider or a customer; the backend keeps one role per phone number. */
  createMember: async (role: 'PROVIDER' | 'CUSTOMER', input: NewMemberInput) => (await apiClient.post<{ id: string; role: string }>('/admin/members', { role, ...input })).data,

  /** Adds a technician, optionally under a provider (a provider profile id). Admin only. */
  createTechnician: async (input: {
    mobileNumber: string;
    name: string;
    providerAgencyId?: string;
    districtId?: number;
    upazilaId?: number;
    /** Workshop or home address. */
    address?: string;
    /** Expertise: the sub-services they work in. */
    serviceIds?: string[];
  }) =>
    (await apiClient.post<{ userId: string }>('/technician-profile', input)).data,

  /** Moves a technician to another provider, or to none (null). */
  changeTechnicianProvider: async (technicianProfileId: string, providerAgencyId: string | null) =>
    (await apiClient.patch(`/technician-profile/${technicianProfileId}/agency`, { providerAgencyId })).data,

  /** Any office staff: adds a technician to a provider's team (same rules as the provider adding one). */
  addProviderTechnician: async (providerUserId: string, input: { mobileNumber: string; name: string }) =>
    (await apiClient.post<{ id: string; name: string; mobileNumber: string }>(`/technician-profile/provider/${providerUserId}/team`, input)).data,

  /** Any office staff: takes a technician out of a provider's team (their account stays). Refused while they have a job running. */
  removeProviderTechnician: async (providerUserId: string, technicianProfileId: string) =>
    (await apiClient.delete<{ id: string; removed: boolean }>(`/technician-profile/provider/${providerUserId}/team/${technicianProfileId}`)).data,

  getDetails: async (memberId: string) => (await apiClient.get<MemberDetails>(`/admin/members/${memberId}`)).data,

  /** Admin only: a provider's own commission percent. Orders they already have keep their old percent. */
  setCommission: async (memberId: string, commissionRate: number | null) =>
    (await apiClient.patch<MemberDetails>(`/admin/members/${memberId}/commission`, { commissionRate })).data,

  /** Admin only: this provider's (and their technicians') requests and job costs approved on their own after an hour unanswered. */
  setAutoApprove: async (memberId: string, enabled: boolean) =>
    (await apiClient.patch<MemberDetails>(`/admin/members/${memberId}/auto-approve`, { enabled })).data,

  /** Admin only: a provider's charge on orders they create themselves; null follows the global rule again. */
  setOwnOrderCharge: async (memberId: string, rate: number | null) =>
    (await apiClient.patch<MemberDetails>(`/admin/members/${memberId}/own-order-charge`, { rate })).data,

  /** Admin only: a permanent (company employee) provider. On sets 100% commission; refused while they have technicians. */
  setCompanyEmployee: async (memberId: string, enabled: boolean) =>
    (await apiClient.patch<MemberDetails>(`/admin/members/${memberId}/company-employee`, { enabled })).data,

  /** Admin only: the provider counts as verified (gets orders) without KYC. */
  setAutoVerified: async (memberId: string, enabled: boolean) =>
    (await apiClient.patch<MemberDetails>(`/admin/members/${memberId}/auto-verified`, { enabled })).data,

  /** Admin only: the provider's name, company name and address area. */
  setProviderProfile: async (memberId: string, profile: { name?: string; companyName?: string | null; districtId?: number; upazilaId?: number }) =>
    (await apiClient.patch<MemberDetails>(`/admin/members/${memberId}/provider-profile`, profile)).data,

  /** Admin only: replaces the upazilas the provider works in. */
  setProviderAreas: async (memberId: string, areas: Array<{ districtId: number; upazilaId: number }>) =>
    (await apiClient.put<MemberDetails>(`/admin/members/${memberId}/service-areas`, { areas })).data,

  /** Admin only: replaces the sub-services the provider works in. */
  setProviderSkills: async (memberId: string, serviceIds: string[]) =>
    (await apiClient.put<MemberDetails>(`/admin/members/${memberId}/skills`, { serviceIds })).data,

  moderate: async (memberId: string, action: ModerationAction, reason?: string) =>
    (await apiClient.post<MemberDetails>(`/admin/members/${memberId}/moderation`, { action, ...(reason?.trim() ? { reason: reason.trim() } : {}) })).data,
};
