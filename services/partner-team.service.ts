import { apiClient } from '@/lib/axios';

export interface TeamSpecialist {
  /** Specialist profile id (the one Assign Worker uses). */
  id: string;
  name: string | null;
  username: string | null;
  profilePhoto: string | null;
  mobileNumber: string;
  /** false for a blocked or banned specialist, who cannot take work. */
  isActive: boolean;
  /** Jobs (accepted or in progress) this specialist has running. */
  activeJobs: number;
  createdAt: string;
}

export interface AddSpecialistRequest {
  /** Full international form, e.g. +8801711223344. */
  mobileNumber: string;
  name: string;
}

/* The signed-in partner's own specialists. The backend only ever reads, adds to or removes from the caller's team. */
export const partnerTeamService = {
  list: async () => (await apiClient.get<TeamSpecialist[]>('/specialist-profile/my-team')).data,

  add: async (body: AddSpecialistRequest) =>
    (await apiClient.post<{ id: string; name: string; mobileNumber: string }>('/specialist-profile/my-team', body)).data,

  /** Takes a specialist out of the team (their account stays). Refused while they have a job running. */
  remove: async (specialistProfileId: string) =>
    (await apiClient.delete<{ id: string; removed: boolean }>(`/specialist-profile/my-team/${specialistProfileId}`)).data,
};
