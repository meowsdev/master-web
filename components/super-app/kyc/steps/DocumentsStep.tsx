'use client';

import { useEffect, useRef } from 'react';
import { Building01Icon, IdentityCardIcon } from '@hugeicons/core-free-icons';
import { OrderField, fieldControlClass } from '@/components/modals/place-order/OrderField';
import { partnerKycService } from '@/services/partner-kyc.service';
import { DocumentUpload } from '../KycDocumentUpload';
import { KycUpload, StepProps, isNid } from '../kyc-draft';
import { useT } from '@/lib/i18n';

/*
 * Step 2: the NID number, both sides of the card and a photo of the partner.
 *
 * "Your photo" starts with the picture already on the account, when there is one (owner, 2026-12-29): a client
 * applying to be a partner has given their face once already. A KYC picture is private and must be the person's
 * own, so the server copies the profile picture into the private store and the form uses that copy; the person
 * can still tap the box and choose another. Only on their own form: an admin filling one in for somebody else
 * would otherwise copy their own picture.
 */
export function DocumentsStep({
  draft,
  setDraft,
  upload = partnerKycService.uploadDocument,
  isMine = false,
  accountPhoto = null,
}: StepProps & { upload?: KycUpload; isMine?: boolean; accountPhoto?: string | null }) {
  const t = useT();
  const hasAskedForProfilePhoto = useRef(false);
  useEffect(() => {
    if (!isMine || !accountPhoto || draft.selfieKey || hasAskedForProfilePhoto.current) return;
    hasAskedForProfilePhoto.current = true;
    partnerKycService
      .photoFromProfilePicture()
      .then((result) => setDraft({ selfieKey: result.key }))
      // Nothing is said: the box simply stays empty and the photo is taken the usual way.
      .catch(() => undefined);
  }, [isMine, accountPhoto, draft.selfieKey, setDraft]);

  return (
    <>
      <OrderField icon={IdentityCardIcon}>
        <input value={draft.nidNumber} onChange={(event) => setDraft({ nidNumber: event.target.value.replace(/[^\d\s]/g, '') })} inputMode="numeric" maxLength={20} placeholder={t('NID number')} className={fieldControlClass} />
      </OrderField>
      {draft.nidNumber.trim() !== '' && !isNid(draft.nidNumber) && <p className="mt-[4px] text-[12px] font-medium text-[#d64545]">{t('An NID number has 10, 13 or 17 digits.')}</p>}
      <OrderField icon={IdentityCardIcon}>
        <input value={draft.tradeLicenseNo} onChange={(event) => setDraft({ tradeLicenseNo: event.target.value })} maxLength={40} placeholder={t('Trade licence number (if you have one)')} className={fieldControlClass} />
      </OrderField>
      {/* The company they own or run (owner, 2026-12-29). It sits with the trade licence, the other business line,
          and it has to be filled in: the step's Next waits for it. */}
      <OrderField icon={Building01Icon}>
        <input
          value={draft.organizationName}
          onChange={(event) => setDraft({ organizationName: event.target.value })}
          maxLength={120}
          placeholder={t('Company or organisation name')}
          className={fieldControlClass}
        />
      </OrderField>
      <p className="mt-[4px] text-[12px] font-medium text-muted">{t('The company you own or run. Required.')}</p>

      <div className="mt-[18px] grid grid-cols-3 gap-[8px]">
        <DocumentUpload label={t('NID front')} fileKey={draft.nidFrontKey} upload={upload} onUploaded={(nidFrontKey) => setDraft({ nidFrontKey })} />
        <DocumentUpload label={t('NID back')} fileKey={draft.nidBackKey} upload={upload} onUploaded={(nidBackKey) => setDraft({ nidBackKey })} />
        <DocumentUpload label={t('Your photo')} fileKey={draft.selfieKey} upload={upload} onUploaded={(selfieKey) => setDraft({ selfieKey })} isPhoto isMine={isMine} />
      </div>
      <p className="mt-[8px] text-[12px] font-medium text-muted">{t('Keep them clear. The NID pictures stay private; your photo becomes your profile picture.')}</p>
    </>
  );
}
