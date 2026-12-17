import { apiClient } from '@/lib/axios';
import { MemberDetails, ModerationAction } from '@/types/admin-member.types';

/* Staff-only. The backend refuses everyone else and decides what each action is allowed to do. */
export interface NewMemberInput {
  mobileNumber: string;
  name?: string;
  companyName?: string;
  districtId?: number;
  upazilaId?: number;
  /** Home address; the backend saves it as their default one. Asked for when adding a client. */
  address?: string;
}

export const adminMembersService = {
  /** Adds a partner or a client; the backend keeps one role per phone number. */
  createMember: async (role: 'PARTNER' | 'CLIENT', input: NewMemberInput) => (await apiClient.post<{ id: string; role: string }>('/admin/members', { role, ...input })).data,

  /** Adds a specialist, optionally under a partner (a partner profile id). Admin only. */
  createSpecialist: async (input: {
    mobileNumber: string;
    name: string;
    partnerAgencyId?: string;
    districtId?: number;
    upazilaId?: number;
    /** Workshop or home address. */
    address?: string;
    /** Expertise: the sub-services they work in. */
    serviceIds?: string[];
  }) =>
    (await apiClient.post<{ userId: string }>('/specialist-profile', input)).data,

  /** Moves a specialist to another partner, or to none (null). */
  changeSpecialistPartner: async (specialistProfileId: string, partnerAgencyId: string | null) =>
    (await apiClient.patch(`/specialist-profile/${specialistProfileId}/agency`, { partnerAgencyId })).data,

  /** Any office staff: adds a specialist to a partner's team (same rules as the partner adding one). */
  addPartnerSpecialist: async (partnerUserId: string, input: { mobileNumber: string; name: string }) =>
    (await apiClient.post<{ id: string; name: string; mobileNumber: string }>(`/specialist-profile/partner/${partnerUserId}/team`, input)).data,

  /** Any office staff: takes a specialist out of a partner's team (their account stays). Refused while they have a job running. */
  removePartnerSpecialist: async (partnerUserId: string, specialistProfileId: string) =>
    (await apiClient.delete<{ id: string; removed: boolean }>(`/specialist-profile/partner/${partnerUserId}/team/${specialistProfileId}`)).data,

  getDetails: async (memberId: string) => (await apiClient.get<MemberDetails>(`/admin/members/${memberId}`)).data,

  /** Admin only: a partner's own commission percent. Orders they already have keep their old percent. */
  setCommission: async (memberId: string, commissionRate: number | null) =>
    (await apiClient.patch<MemberDetails>(`/admin/members/${memberId}/commission`, { commissionRate })).data,

  /** Admin only: how much this partner may owe and still accept work, in taka; null follows the shared limit. */
  setDueLimit: async (memberId: string, dueLimit: number | null) =>
    (await apiClient.patch<MemberDetails>(`/admin/members/${memberId}/due-limit`, { dueLimit })).data,

  /** Admin only: this partner's (and their specialists') requests and job costs approved on their own after an hour unanswered. */
  setAutoApprove: async (memberId: string, enabled: boolean) =>
    (await apiClient.patch<MemberDetails>(`/admin/members/${memberId}/auto-approve`, { enabled })).data,

  /** Admin only: a partner's charge on orders they create themselves; null follows the global rule again. */
  setOwnOrderCharge: async (memberId: string, rate: number | null) =>
    (await apiClient.patch<MemberDetails>(`/admin/members/${memberId}/own-order-charge`, { rate })).data,

  /** Admin only: a permanent (company employee) partner. On sets 100% commission; refused while they have specialists. */
  setCompanyEmployee: async (memberId: string, enabled: boolean) =>
    (await apiClient.patch<MemberDetails>(`/admin/members/${memberId}/company-employee`, { enabled })).data,

  /** Admin only: the partner counts as verified (gets orders) without KYC. */
  setAutoVerified: async (memberId: string, enabled: boolean) =>
    (await apiClient.patch<MemberDetails>(`/admin/members/${memberId}/auto-verified`, { enabled })).data,

  /** Admin only: paid verification (the blue tick beside their name), switched on once the payment is in. */
  setPayVerified: async (memberId: string, enabled: boolean) =>
    (await apiClient.patch<MemberDetails>(`/admin/members/${memberId}/pay-verified`, { enabled })).data,

  /** Admin only: the partner's name, company name and address area. */
  setPartnerProfile: async (memberId: string, profile: { name?: string; companyName?: string | null; districtId?: number; upazilaId?: number }) =>
    (await apiClient.patch<MemberDetails>(`/admin/members/${memberId}/partner-profile`, profile)).data,

  /** Admin only: replaces the upazilas the partner works in. */
  setPartnerAreas: async (memberId: string, areas: Array<{ districtId: number; upazilaId: number }>) =>
    (await apiClient.put<MemberDetails>(`/admin/members/${memberId}/service-areas`, { areas })).data,

  /** Admin only: replaces the sub-services the partner works in. */
  setPartnerSkills: async (memberId: string, serviceIds: string[]) =>
    (await apiClient.put<MemberDetails>(`/admin/members/${memberId}/skills`, { serviceIds })).data,

  moderate: async (memberId: string, action: ModerationAction, reason?: string) =>
    (await apiClient.post<MemberDetails>(`/admin/members/${memberId}/moderation`, { action, ...(reason?.trim() ? { reason: reason.trim() } : {}) })).data,
};
