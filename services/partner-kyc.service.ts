import { apiClient } from '@/lib/axios';
import { shrinkImageFile } from '@/lib/image-compress';
import { PartnerServiceArea } from '@/services/partner-areas.service';
import { ServiceAssigneeItem } from '@/services/service-assignee.service';
import { ServiceKind } from '@/types/catalog.types';

export type KycStatus = 'PENDING' | 'APPROVED' | 'REJECTED';
export type KycGender = 'MALE' | 'FEMALE' | 'OTHER';

export interface EmergencyContact {
  name: string;
  relation: string;
  phone: string;
}

/** A partner's verification. The three picture fields hold private file keys, shown only through `fileBlob`. */
export interface PartnerKyc {
  id: string;
  status: KycStatus;
  fullName: string | null;
  fatherName: string | null;
  motherName: string | null;
  gender: KycGender | null;
  contactPhone: string | null;
  /** The address on the NID. */
  districtId: number | null;
  upazilaId: number | null;
  postCode: string | null;
  addressDetail: string | null;
  nidNumber: string | null;
  tradeLicenseNo: string | null;
  /** The company or organisation the partner owns or runs. Null on a verification sent before it was asked for. */
  organizationName: string | null;
  nidFrontUrl: string | null;
  nidBackUrl: string | null;
  selfieUrl: string | null;
  emergencyContacts: EmergencyContact[];
  submittedAt: string | null;
  termsAcceptedAt?: string | null;
  termsVersion?: string | null;
  reviewedAt: string | null;
  rejectReason: string | null;
}

/** What one step of the form sends while it is being saved half way: everything optional. */
export interface KycDraftBody {
  fullName?: string;
  fatherName?: string;
  motherName?: string;
  gender?: KycGender | '';
  districtId?: number;
  upazilaId?: number;
  postCode?: string;
  addressDetail?: string;
  nidNumber?: string;
  tradeLicenseNo?: string;
  organizationName?: string;
  nidFrontKey?: string;
  nidBackKey?: string;
  selfieKey?: string;
  bio?: string;
  experienceYears?: number;
  portfolioLinks?: string[];
  cvLink?: string;
  cvFileKey?: string;
  emergencyContacts?: Array<{ name?: string; relation?: string; phone?: string }>;
}

export interface MyKyc {
  kyc: PartnerKyc | null;
  /** Approved, or a partner from before KYC still in their grace period. */
  canReceiveOrders: boolean;
  /** Until when an unverified partner from before KYC still gets orders; null when there is none. */
  graceUntil: string | null;
  hasServiceAreas: boolean;
  /**
   * Which kind of partner this is (docs/digital-service.md): HOME goes to the client's address, DIGITAL works
   * online. Missing (an older backend): HOME. The verification form follows it.
   */
  kind?: ServiceKind;
  /** Digital partners: what they are good at, asked instead of work areas. */
  bio?: string | null;
  experienceYears?: number | null;
  /** Their work links, the portfolio first, then LinkedIn and the rest; and their CV as a link or a file. */
  portfolioLinks?: string[];
  cvLink?: string | null;
  cvFileKey?: string | null;
  accountName: string | null;
  /** The login number, to start the form's phone field with. */
  accountPhone: string | null;
  /**
   * What the account already holds, so a client applying to be a partner does not fill in what they have given
   * once (owner, 2026-12-29). The form uses each of these only where it is still empty. Missing on an older
   * backend, and then the form simply starts empty, as before.
   */
  accountDistrictId?: number | null;
  accountUpazilaId?: number | null;
  accountAddress?: string | null;
  accountPhoto?: string | null;
}

/*
 * What the office reads of a member's verification: the very same thing the partner reads of their own, because
 * it is the same form filled in for them (owner, 2026-12-30). `mobileNumber` is their login number, which the
 * office also shows outside the form.
 */
export interface MemberKyc extends MyKyc {
  mobileNumber: string;
}

export interface SubmitKycRequest {
  fullName: string;
  fatherName: string;
  motherName: string;
  gender: KycGender;
  postCode: string;
  districtId: number;
  upazilaId: number;
  addressDetail: string;
  nidNumber: string;
  /** The company or organisation they own or run: the server refuses a send without one. */
  organizationName: string;
  nidFrontKey: string;
  nidBackKey: string;
  selfieKey: string;
  tradeLicenseNo?: string;
  /** Digital partners only: bio, years of experience, work links and the CV. */
  bio?: string;
  experienceYears?: number;
  portfolioLinks?: string[];
  cvLink?: string;
  cvFileKey?: string;
  emergencyContacts: EmergencyContact[];
  /** The partner terms were read and accepted just before sending; the server keeps when and which version. */
  acceptTerms: true;
  termsVersion: string;
}

export type AdminVerifyKycRequest = Omit<SubmitKycRequest, 'acceptTerms' | 'termsVersion'> & {
  /** Replaces the partner's work areas; leave out to keep them. */
  serviceAreas?: Array<{ districtId: number; upazilaId: number }>;
  /** The office accepted the partner terms with them; left out, the partner accepts on their first visit. */
  acceptTerms?: true;
  termsVersion?: string;
};

export const partnerKycService = {
  getMine: async () => (await apiClient.get<MyKyc>('/partner-kyc/me')).data,

  /**
   * A client starts becoming a partner on the same number; then the KYC can be filled in. Safe to repeat.
   * `kind` is the sort of work they signed up for (docs/digital-service.md); left out, Home & Field as before.
   */
  apply: async (kind?: ServiceKind) => (await apiClient.post<MyKyc>('/partner-kyc/apply', kind ? { kind } : {})).data,

  /**
   * Saves the form half way (owner, 2026-12-17): one step's Save button keeps what is typed so far, so the
   * applicant can stop and come back to the next step later. Nothing is sent for review; a field left out keeps
   * whatever was saved before it.
   */
  saveDraft: async (body: KycDraftBody) => (await apiClient.patch<MyKyc>('/partner-kyc/me/draft', body)).data,

  /** A digital partner's CV (PDF or a picture of it): sent as it is, never shrunk, and kept private like the rest. */
  uploadCv: async (file: File) => {
    const body = new FormData();
    body.append('file', file);
    return (await apiClient.post<{ key: string }>('/partner-kyc/me/documents', body, { headers: { 'Content-Type': 'multipart/form-data' } })).data;
  },

  /** One private picture; the returned key goes into the form. */
  uploadDocument: async (file: File) => {
    const body = new FormData();
    body.append('file', await shrinkImageFile(file, 'document'));
    return (await apiClient.post<{ key: string }>('/partner-kyc/me/documents', body, { headers: { 'Content-Type': 'multipart/form-data' } })).data;
  },

  /** "Your photo" taken from the picture already on the account: the server copies it and returns its key. */
  photoFromProfilePicture: async () => (await apiClient.post<{ key: string }>('/partner-kyc/me/documents/from-profile-photo')).data,

  submit: async (request: SubmitKycRequest) => (await apiClient.put<MyKyc>('/partner-kyc/me', request)).data,

  /** A private picture, fetched with the login (a plain <img src> could not prove who is looking). */
  fileBlob: async (key: string) => (await apiClient.get<Blob>(`/partner-kyc/files/${encodeURIComponent(key)}`, { responseType: 'blob' })).data,

  /** Admin / manager: how many verifications are sent and waiting (the rail badge). */
  countRequests: async () => (await apiClient.get<{ count: number }>('/partner-kyc/requests/count')).data.count,

  getForMember: async (userId: string) => (await apiClient.get<MemberKyc>(`/partner-kyc/member/${userId}`)).data,

  /*
   * The office filling a member's form in uses the very same form the partner uses on their own (owner,
   * 2026-12-30), so it needs the same things done for the member: keep a half-filled step, change the kind of
   * partner, upload a CV, and read and save the work areas and services of step 3. Each one is the member's
   * twin of the `me` call above it, answering in the same shape.
   */
  saveDraftForMember: async (userId: string, body: KycDraftBody) => (await apiClient.patch<MemberKyc>(`/partner-kyc/member/${userId}/draft`, body)).data,

  /** A CV goes up as it is (a PDF is never shrunk), like the partner's own. */
  uploadCvForMember: async (userId: string, file: File) => {
    const body = new FormData();
    body.append('file', file);
    return (await apiClient.post<{ key: string }>(`/partner-kyc/member/${userId}/documents`, body, { headers: { 'Content-Type': 'multipart/form-data' } })).data;
  },

  memberAreas: async (userId: string) => (await apiClient.get<PartnerServiceArea[]>(`/partner-kyc/member/${userId}/service-areas`)).data,

  saveMemberAreas: async (userId: string, areas: PartnerServiceArea[]) =>
    (await apiClient.put<PartnerServiceArea[]>(`/partner-kyc/member/${userId}/service-areas`, { areas })).data,

  memberSkills: async (userId: string) => (await apiClient.get<ServiceAssigneeItem[]>(`/partner-kyc/member/${userId}/skills`)).data,

  saveMemberSkills: async (userId: string, serviceIds: string[]) =>
    (await apiClient.put<ServiceAssigneeItem[]>(`/partner-kyc/member/${userId}/skills`, { serviceIds })).data,

  /** Admin: one picture for this partner (it is the partner's file, like their own upload). */
  uploadForMember: async (userId: string, file: File) => {
    const body = new FormData();
    body.append('file', await shrinkImageFile(file, 'document'));
    return (await apiClient.post<{ key: string }>(`/partner-kyc/member/${userId}/documents`, body, { headers: { 'Content-Type': 'multipart/form-data' } })).data;
  },

  /** Admin: the partner's whole KYC, entered for them and verified at once (they accept the terms on first visit). */
  /** Opens a partner side for an existing account (a specialist or client); their role does not change. */
  applyForMember: async (userId: string, kind?: ServiceKind) => (await apiClient.post<MemberKyc>(`/partner-kyc/member/${userId}/apply`, kind ? { kind } : {})).data,

  verifyForMember: async (userId: string, request: AdminVerifyKycRequest) =>
    (await apiClient.put<MemberKyc>(`/partner-kyc/member/${userId}`, request)).data,

  review: async (kycId: string, status: 'APPROVED' | 'REJECTED', reason?: string) =>
    (await apiClient.patch<PartnerKyc>(`/partner-kyc/${kycId}/status`, { status, reason })).data,
};
