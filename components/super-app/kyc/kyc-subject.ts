/*
 * Whose verification form this is.
 *
 * There is one partner application form in the app and only one (owner, 2026-12-30): what a client fills in when
 * they press "Switch to Partner" is, field for field, what the office fills in when it adds a partner or completes
 * one for somebody. Before this, three screens each carried their own idea of the form and drifted apart — the
 * office's had no Home & Field / Digital tabs, no services to tick and a company name the partner's never asked.
 *
 * So the form itself knows nothing about who is filling it in. It asks this object, and the two answers below are
 * the only difference between a partner doing it themselves and the office doing it for them.
 */
import type { KycDraftBody, MyKyc, SubmitKycRequest } from '@/services/partner-kyc.service';
import { partnerKycService } from '@/services/partner-kyc.service';
import type { ServiceKind } from '@/types/catalog.types';
import type { KycUpload } from './kyc-draft';

export interface KycSubject {
  /** The account the form is being filled in for. */
  userId: string;
  /** The person's own form. False: the office is filling it in on their behalf. */
  isMine: boolean;
  /** Where the loaded form is cached, so one account never reads another's. */
  queryKey: readonly unknown[];
  load: () => Promise<MyKyc>;
  /** Home & Field or Digital, picked on the tabs at step 3. */
  setKind: (kind: ServiceKind) => Promise<MyKyc>;
  /** Keeps a step's answers, so the form can be left half way and carried on later. */
  saveDraft: (body: KycDraftBody) => Promise<MyKyc>;
  /** Where step 2's pictures go. */
  upload: KycUpload;
  /** A digital partner's CV: sent as it is, never shrunk. */
  uploadCv: (file: File) => Promise<{ key: string }>;
  /**
   * The finished form. A person sending their own waits for the office to approve it; the office filling one in
   * has already decided, so theirs is verified as it is saved (owner, 2026-12-30).
   */
  finish: (form: SubmitKycRequest) => Promise<unknown>;
}

/** The partner's own form, filled in and sent by them; the office approves it afterwards. */
export const mySubject = (userId: string): KycSubject => ({
  userId,
  isMine: true,
  queryKey: ['partner-kyc', userId],
  load: partnerKycService.getMine,
  setKind: (kind) => partnerKycService.apply(kind),
  saveDraft: partnerKycService.saveDraft,
  upload: partnerKycService.uploadDocument,
  uploadCv: partnerKycService.uploadCv,
  finish: (form) => partnerKycService.submit(form),
});

/** The same form, filled in by an admin or a counselor for a member: verified the moment it is saved. */
export const memberSubject = (userId: string): KycSubject => ({
  userId,
  isMine: false,
  queryKey: ['partner-kyc-member', userId],
  load: () => partnerKycService.getForMember(userId),
  setKind: (kind) => partnerKycService.applyForMember(userId, kind),
  saveDraft: (body) => partnerKycService.saveDraftForMember(userId, body),
  upload: (file) => partnerKycService.uploadForMember(userId, file),
  uploadCv: (file) => partnerKycService.uploadCvForMember(userId, file),
  finish: ({ acceptTerms, termsVersion, ...form }) => partnerKycService.verifyForMember(userId, { ...form, acceptTerms, termsVersion }),
});
