'use client';

import { IdentityCardIcon } from '@hugeicons/core-free-icons';
import { OrderField, fieldControlClass } from '@/components/modals/place-order/OrderField';
import { partnerKycService } from '@/services/partner-kyc.service';
import { DocumentUpload } from '../KycDocumentUpload';
import { KycUpload, StepProps, isNid } from '../kyc-draft';
import { useT } from '@/lib/i18n';

/* Step 2: the NID number, both sides of the card and a photo of the partner. */
export function DocumentsStep({ draft, setDraft, upload = partnerKycService.uploadDocument, isMine = false }: StepProps & { upload?: KycUpload; isMine?: boolean }) {
  const t = useT();
  return (
    <>
      <OrderField icon={IdentityCardIcon}>
        <input value={draft.nidNumber} onChange={(event) => setDraft({ nidNumber: event.target.value.replace(/[^\d\s]/g, '') })} inputMode="numeric" maxLength={20} placeholder={t('NID number')} className={fieldControlClass} />
      </OrderField>
      {draft.nidNumber.trim() !== '' && !isNid(draft.nidNumber) && <p className="mt-[4px] text-[12px] font-medium text-[#d64545]">{t('An NID number has 10, 13 or 17 digits.')}</p>}
      <OrderField icon={IdentityCardIcon}>
        <input value={draft.tradeLicenseNo} onChange={(event) => setDraft({ tradeLicenseNo: event.target.value })} maxLength={40} placeholder={t('Trade licence number (if you have one)')} className={fieldControlClass} />
      </OrderField>
      <div className="mt-[18px] grid grid-cols-3 gap-[8px]">
        <DocumentUpload label={t('NID front')} fileKey={draft.nidFrontKey} upload={upload} onUploaded={(nidFrontKey) => setDraft({ nidFrontKey })} />
        <DocumentUpload label={t('NID back')} fileKey={draft.nidBackKey} upload={upload} onUploaded={(nidBackKey) => setDraft({ nidBackKey })} />
        <DocumentUpload label={t('Your photo')} fileKey={draft.selfieKey} upload={upload} onUploaded={(selfieKey) => setDraft({ selfieKey })} isPhoto isMine={isMine} />
      </div>
      <p className="mt-[8px] text-[12px] font-medium text-muted">{t('Keep them clear. The NID pictures stay private; your photo becomes your profile picture.')}</p>
    </>
  );
}
