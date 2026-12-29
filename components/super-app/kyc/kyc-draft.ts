/*
 * The partner verification form: what it holds, what it is worth, and what each of its four steps still needs.
 * Split out of PartnerKycPanel.tsx (887 lines) so the form's rules sit apart from the screens that show them —
 * the partner's own wizard and the two admin fill-in panels all check against these.
 */
import { EmergencyContact, KycDraftBody, KycGender, MyKyc } from '@/services/partner-kyc.service';
import type { ServiceKind } from '@/types/catalog.types';

export const myKycQueryKey = (userId: string) => ['partner-kyc', userId];

export const RELATIONS = ['Father', 'Mother', 'Brother', 'Sister', 'Wife', 'Husband', 'Son', 'Daughter', 'Relative', 'Friend'];
export const GENDERS: Array<{ value: KycGender; label: string }> = [
  { value: 'MALE', label: 'Male' },
  { value: 'FEMALE', label: 'Female' },
  { value: 'OTHER', label: 'Other' },
];
export const STEPS = ['Personal details', 'NID and photos', 'Service areas', 'Emergency contacts'] as const;
/**
 * A digital partner works online, so step 3 asks what they are good at instead of where they go
 * (docs/digital-service.md). Everything else is the same form.
 */
export const DIGITAL_STEPS = ['Personal details', 'NID and photos', 'Skills and profile', 'Emergency contacts'] as const;
export const stepsFor = (kind?: ServiceKind): readonly string[] => (kind === 'DIGITAL' ? DIGITAL_STEPS : STEPS);

export const isBdMobile = (phone: string) => /^(?:\+?880|0)?1[3-9]\d{8}$/.test(phone.replace(/[\s-]/g, ''));
/** Digital partners: every work link is optional, added one at a time, up to this many (owner, 2026-12-12). */
export const MAX_LINKS = 6;
export const isWebLink = (value: string | undefined) => /^https?:\/\/\S+$/i.test((value ?? '').trim());
/** The form always shows at least one empty box, so there is somewhere to type without pressing Add first. */
export const toLinkSlots = (links: string[] = []) => (links.length > 0 ? links.slice(0, MAX_LINKS) : ['']);
export const isNid = (nid: string) => /^(\d{10}|\d{13}|\d{17})$/.test(nid.replace(/\s/g, ''));
/** "+8801712345678" → "01712345678", the way people type it. */
export const localPhone = (phone: string | null) => (phone ? phone.replace(/^\+?880/, '0') : '');
export const EMPTY_CONTACT: EmergencyContact = { name: '', relation: '', phone: '' };
export const STEP_NUMBERS = ['1', '2', '3', '4'];


export interface KycDraft {
  step: number;
  fullName: string;
  fatherName: string;
  motherName: string;
  contactPhone: string;
  gender: KycGender | '';
  districtId: number | null;
  upazilaId: number | null;
  postCode: string;
  addressDetail: string;
  nidNumber: string;
  tradeLicenseNo: string;
  /** The company or organisation they own or run (owner, 2026-12-29): asked with the NID, and required to send. */
  organizationName: string;
  nidFrontKey: string;
  nidBackKey: string;
  selfieKey: string;
  /** Digital partners only: what they are good at, how long, their work links and their CV. */
  bio: string;
  experienceYears: string;
  /** Work links, all optional; the person adds a box at a time (portfolio, LinkedIn, GitHub...). */
  links: string[];
  cvLink: string;
  cvFileKey: string;
  contacts: EmergencyContact[];
}

/** The form so far, from what was sent before (a rejected or pending one) or from the account. */
/*
 * What a half-filled form sends (owner, 2026-12-17). The whole draft goes every time, so Save on any step keeps
 * everything typed so far; the server checks nothing until the form is sent.
 */
export function toDraftBody(draft: KycDraft): KycDraftBody {
  return {
    fullName: draft.fullName,
    fatherName: draft.fatherName,
    motherName: draft.motherName,
    gender: draft.gender,
    districtId: draft.districtId ?? undefined,
    upazilaId: draft.upazilaId ?? undefined,
    postCode: draft.postCode,
    addressDetail: draft.addressDetail,
    nidNumber: draft.nidNumber,
    tradeLicenseNo: draft.tradeLicenseNo,
    organizationName: draft.organizationName,
    nidFrontKey: draft.nidFrontKey,
    nidBackKey: draft.nidBackKey,
    selfieKey: draft.selfieKey,
    bio: draft.bio,
    experienceYears: /^\d{1,2}$/.test(draft.experienceYears.trim()) ? Number(draft.experienceYears) : undefined,
    portfolioLinks: draft.links.filter((link) => link.trim()),
    cvLink: draft.cvLink,
    cvFileKey: draft.cvFileKey,
    emergencyContacts: draft.contacts.map((contact) => ({ name: contact.name, relation: contact.relation, phone: contact.phone })),
  };
}

/*
 * The form half filled in before it is opened. A client applying to be a partner has already given their name,
 * their district and upazila and their address, so those come from the account (owner, 2026-12-29); what the form
 * itself saved earlier always wins, and anything the account does not hold stays empty to be typed.
 */
export function startingDraft(info: MyKyc): KycDraft {
  const kyc = info.kyc;
  // The account's address only when the form has no district of its own: a district without its upazila, or an
  // upazila from another district, would be worse than an empty pair.
  const hasFormAddress = Boolean(kyc?.districtId && kyc?.upazilaId);
  return {
    step: 0,
    fullName: kyc?.fullName ?? info.accountName ?? '',
    fatherName: kyc?.fatherName ?? '',
    motherName: kyc?.motherName ?? '',
    // Always the login number: shown, never edited (the server keeps it too).
    contactPhone: localPhone(info.accountPhone),
    gender: kyc?.gender ?? '',
    districtId: (hasFormAddress ? kyc?.districtId : info.accountDistrictId) ?? null,
    upazilaId: (hasFormAddress ? kyc?.upazilaId : info.accountUpazilaId) ?? null,
    postCode: kyc?.postCode ?? '',
    addressDetail: kyc?.addressDetail || info.accountAddress || '',
    nidNumber: kyc?.nidNumber ?? '',
    tradeLicenseNo: kyc?.tradeLicenseNo ?? '',
    organizationName: kyc?.organizationName ?? '',
    nidFrontKey: kyc?.nidFrontUrl ?? '',
    nidBackKey: kyc?.nidBackUrl ?? '',
    selfieKey: kyc?.selfieUrl ?? '',
    bio: info.bio ?? '',
    experienceYears: info.experienceYears ? String(info.experienceYears) : '',
    links: toLinkSlots(info.portfolioLinks),
    cvLink: info.cvLink ?? '',
    cvFileKey: info.cvFileKey ?? '',
    contacts: kyc?.emergencyContacts.length ? kyc.emergencyContacts.map((contact) => ({ ...contact, phone: localPhone(contact.phone) })) : [EMPTY_CONTACT, EMPTY_CONTACT],
  };
}

/**
 * What each of the four parts still needs, in the words the form uses: personal details, NID and pictures, work
 * areas, family numbers. Shared by the partner's wizard and the admin's fill-in form, so both check the same.
 */
export function kycMissingByStep(draft: KycDraft, hasServiceAreas: boolean, kind: ServiceKind = 'HOME', hasSkills = false): string[][] {
  // A digital partner is asked what they are good at instead of where they work (docs/digital-service.md).
  const thirdStep =
    kind === 'DIGITAL'
      ? [
          // Saved by the step's Next, like a Home & Field partner's areas.
          !hasSkills && 'a service',
          draft.bio.trim().length < 20 && 'about yourself (20+ characters)',
          !/^\d{1,2}$/.test(draft.experienceYears.trim()) && 'years of experience',
          // Every link is optional; only what was typed has to be a real link.
          draft.links.some((link) => link.trim() && !isWebLink(link)) && 'links must start with https://',
          !draft.cvLink.trim() && !draft.cvFileKey && 'a CV',
          draft.cvLink.trim() && !isWebLink(draft.cvLink) && 'a valid CV link',
        ]
      : [!hasServiceAreas && 'a service area'];
  return [
    [
      draft.fullName.trim().length < 2 && 'name',
      draft.fatherName.trim().length < 2 && 'father',
      draft.motherName.trim().length < 2 && 'mother',
      !draft.gender && 'gender',
      (!draft.districtId || !draft.upazilaId) && 'district, upazila',
      !/^\d{4}$/.test(draft.postCode) && 'post code',
      draft.addressDetail.trim().length < 3 && 'address',
    ],
    [
      !isNid(draft.nidNumber) && 'NID number',
      draft.organizationName.trim().length < 2 && 'organisation name',
      !draft.nidFrontKey && 'NID front',
      !draft.nidBackKey && 'NID back',
      !draft.selfieKey && 'your photo',
    ],
    thirdStep,
    [draft.contacts.some((contact) => contact.name.trim().length < 2 || !contact.relation || !isBdMobile(contact.phone)) && 'emergency contacts'],
  ].map((items) => items.filter((item): item is string => Boolean(item)));
}

/** An empty form for someone with this login number (an admin filling in a new partner's KYC). */
export const emptyKycDraft = (loginNumber: string | null): KycDraft => ({
  step: 0,
  fullName: '',
  fatherName: '',
  motherName: '',
  contactPhone: localPhone(loginNumber),
  gender: '',
  districtId: null,
  upazilaId: null,
  postCode: '',
  addressDetail: '',
  nidNumber: '',
  tradeLicenseNo: '',
  organizationName: '',
  nidFrontKey: '',
  nidBackKey: '',
  selfieKey: '',
  bio: '',
  experienceYears: '',
  links: toLinkSlots(),
  cvLink: '',
  cvFileKey: '',
  contacts: [EMPTY_CONTACT, EMPTY_CONTACT],
});

export type StepProps = {
  draft: KycDraft;
  setDraft: (change: Partial<KycDraft>) => void;
  /**
   * The office filling this in for someone who has no account yet (Add partner): the number is typed here and
   * becomes the account's login number. The partner's own form never lets it be changed.
   */
  editablePhone?: boolean;
  /** Set once the account exists: the number is kept on screen but no longer editable. */
  isPhoneLocked?: boolean;
};
/** Where a KYC picture is uploaded: the partner's own, or an admin's on their behalf. */
export type KycUpload = (file: File) => Promise<{ key: string }>;
