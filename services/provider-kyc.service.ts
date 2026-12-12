import { apiClient } from '@/lib/axios';
import { shrinkImageFile } from '@/lib/image-compress';
import { ServiceKind } from '@/types/catalog.types';

export type KycStatus = 'PENDING' | 'APPROVED' | 'REJECTED';
export type KycGender = 'MALE' | 'FEMALE' | 'OTHER';

export interface EmergencyContact {
  name: string;
  relation: string;
  phone: string;
}

/** A provider's verification. The three picture fields hold private file keys, shown only through `fileBlob`. */
export interface ProviderKyc {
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

export interface MyKyc {
  kyc: ProviderKyc | null;
  /** Approved, or a provider from before KYC still in their grace period. */
  canReceiveOrders: boolean;
  /** Until when an unverified provider from before KYC still gets orders; null when there is none. */
  graceUntil: string | null;
  hasServiceAreas: boolean;
  /**
   * Which kind of provider this is (docs/digital-service.md): HOME goes to the customer's address, DIGITAL works
   * online. Missing (an older backend): HOME. The verification form follows it.
   */
  kind?: ServiceKind;
  /** Digital providers: what they are good at, asked instead of work areas. */
  bio?: string | null;
  experienceYears?: number | null;
  /** Their work links, the portfolio first, then LinkedIn and the rest; and their CV as a link or a file. */
  portfolioLinks?: string[];
  cvLink?: string | null;
  cvFileKey?: string | null;
  accountName: string | null;
  /** The login number, to start the form's phone field with. */
  accountPhone: string | null;
}

export interface MemberKyc extends Omit<MyKyc, 'hasServiceAreas' | 'accountPhone'> {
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
  nidFrontKey: string;
  nidBackKey: string;
  selfieKey: string;
  tradeLicenseNo?: string;
  /** Digital providers only: bio, years of experience, work links and the CV. */
  bio?: string;
  experienceYears?: number;
  portfolioLinks?: string[];
  cvLink?: string;
  cvFileKey?: string;
  emergencyContacts: EmergencyContact[];
  /** The provider terms were read and accepted just before sending; the server keeps when and which version. */
  acceptTerms: true;
  termsVersion: string;
}

export type AdminVerifyKycRequest = Omit<SubmitKycRequest, 'acceptTerms' | 'termsVersion'> & {
  /** Replaces the provider's work areas; leave out to keep them. */
  serviceAreas?: Array<{ districtId: number; upazilaId: number }>;
  /** The office accepted the provider terms with them; left out, the provider accepts on their first visit. */
  acceptTerms?: true;
  termsVersion?: string;
};

export const providerKycService = {
  getMine: async () => (await apiClient.get<MyKyc>('/provider-kyc/me')).data,

  /**
   * A customer starts becoming a provider on the same number; then the KYC can be filled in. Safe to repeat.
   * `kind` is the sort of work they signed up for (docs/digital-service.md); left out, Home & Field as before.
   */
  apply: async (kind?: ServiceKind) => (await apiClient.post<MyKyc>('/provider-kyc/apply', kind ? { kind } : {})).data,

  /** A digital provider's CV (PDF or a picture of it): sent as it is, never shrunk, and kept private like the rest. */
  uploadCv: async (file: File) => {
    const body = new FormData();
    body.append('file', file);
    return (await apiClient.post<{ key: string }>('/provider-kyc/me/documents', body, { headers: { 'Content-Type': 'multipart/form-data' } })).data;
  },

  /** One private picture; the returned key goes into the form. */
  uploadDocument: async (file: File) => {
    const body = new FormData();
    body.append('file', await shrinkImageFile(file, 'document'));
    return (await apiClient.post<{ key: string }>('/provider-kyc/me/documents', body, { headers: { 'Content-Type': 'multipart/form-data' } })).data;
  },

  submit: async (request: SubmitKycRequest) => (await apiClient.put<MyKyc>('/provider-kyc/me', request)).data,

  /** A private picture, fetched with the login (a plain <img src> could not prove who is looking). */
  fileBlob: async (key: string) => (await apiClient.get<Blob>(`/provider-kyc/files/${encodeURIComponent(key)}`, { responseType: 'blob' })).data,

  /** Admin / manager: how many verifications are sent and waiting (the rail badge). */
  countRequests: async () => (await apiClient.get<{ count: number }>('/provider-kyc/requests/count')).data.count,

  getForMember: async (userId: string) => (await apiClient.get<MemberKyc>(`/provider-kyc/member/${userId}`)).data,

  /** Admin: one picture for this provider (it is the provider's file, like their own upload). */
  uploadForMember: async (userId: string, file: File) => {
    const body = new FormData();
    body.append('file', await shrinkImageFile(file, 'document'));
    return (await apiClient.post<{ key: string }>(`/provider-kyc/member/${userId}/documents`, body, { headers: { 'Content-Type': 'multipart/form-data' } })).data;
  },

  /** Admin: the provider's whole KYC, entered for them and verified at once (they accept the terms on first visit). */
  /** Opens a provider side for an existing account (a technician or customer); their role does not change. */
  applyForMember: async (userId: string) => (await apiClient.post<MemberKyc>(`/provider-kyc/member/${userId}/apply`)).data,

  verifyForMember: async (userId: string, request: AdminVerifyKycRequest) =>
    (await apiClient.put<MemberKyc>(`/provider-kyc/member/${userId}`, request)).data,

  review: async (kycId: string, status: 'APPROVED' | 'REJECTED', reason?: string) =>
    (await apiClient.patch<ProviderKyc>(`/provider-kyc/${kycId}/status`, { status, reason })).data,
};
