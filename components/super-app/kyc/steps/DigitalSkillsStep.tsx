'use client';

import { useState } from 'react';
import { translate, useT } from '@/lib/i18n';
import { toast } from 'sonner';
import { HugeiconsIcon } from '@hugeicons/react';
import { Briefcase01Icon, Delete02Icon, File01Icon, Link01Icon, PlusSignIcon } from '@hugeicons/core-free-icons';
import { OrderField, fieldControlClass } from '@/components/modals/place-order/OrderField';
import { PartnerSkillsSection } from '@/components/modals/profile/PartnerSkillsSection';
import { partnerKycService } from '@/services/partner-kyc.service';
import { apiErrorMessage } from '@/lib/api-error';
import { KycDraft, MAX_LINKS } from '../kyc-draft';

/* Step 3, digital partners only: what they are good at and the proof of it, in place of the areas they travel to. */
export function DigitalSkillsStep({
  userId,
  draft,
  setDraft,
  uploadCv = partnerKycService.uploadCv,
  forMember = false,
  onSkillsChange,
}: {
  userId: string;
  draft: KycDraft;
  setDraft: (change: Partial<KycDraft>) => void;
  /** Where the CV goes: the applicant's own, or the office's on their behalf (owner, 2026-12-30). */
  uploadCv?: (file: File) => Promise<{ key: string }>;
  /** The office filling this partner's form in for them: the picker reads and saves over its own routes. */
  forMember?: boolean;
  /** What is ticked right now: the form's Next saves it, so the picker has no Save of its own (owner, 2026-12-29). */
  onSkillsChange?: (serviceIds: string[]) => void;
}) {
  const t = useT();
  const [isUploadingCv, setIsUploadingCv] = useState(false);

  const pickCv = async (file: File) => {
    if (file.size > 5 * 1024 * 1024) {
      toast.error(translate('The file cannot be more than 5MB'));
      return;
    }
    setIsUploadingCv(true);
    try {
      const { key } = await uploadCv(file);
      setDraft({ cvFileKey: key });
    } catch (error) {
      toast.error(apiErrorMessage(error, translate('The CV was not uploaded, please try again')));
    } finally {
      setIsUploadingCv(false);
    }
  };

  const setLink = (index: number, value: string) =>
    setDraft({ links: draft.links.map((link, slot) => (slot === index ? value : link)) });
  const addLink = () => setDraft({ links: [...draft.links, ''] });
  // The last box is never taken away, so there is always somewhere to type.
  const removeLink = (index: number) => setDraft({ links: draft.links.filter((_, slot) => slot !== index) });

  return (
    <>
      <label className="mt-[18px] block">
        <span className="text-[13px] font-semibold text-ink">{t('About yourself')}</span>
        <textarea
          value={draft.bio}
          onChange={(event) => setDraft({ bio: event.target.value })}
          rows={4}
          maxLength={600}
          placeholder={t('Your work, skills and what you have done')}
          className="mt-[6px] w-full rounded-[10px] border border-line bg-white p-[12px] text-[14px] font-medium text-ink outline-none focus:border-primary"
        />
      </label>
      {/* The same picker as Edit Profile, showing digital categories only (owner, 2026-12-12). It saves on its
          own button, like the work areas of a Home & Field partner. */}
      <div className="mt-[4px]">
        <PartnerSkillsSection userId={userId} kind="DIGITAL" showSaveButton={false} forMember={forMember} onSelectionChange={onSkillsChange} />
      </div>

      <OrderField icon={Briefcase01Icon}>
        <input
          value={draft.experienceYears}
          onChange={(event) => setDraft({ experienceYears: event.target.value.replace(/\D/g, '').slice(0, 2) })}
          inputMode="numeric"
          aria-label={t('Years of experience')}
          placeholder={t('Years of experience')}
          className={fieldControlClass}
        />
      </OrderField>

      {/* Every link is optional: a box at a time, added with the button (owner, 2026-12-12). */}
      <p className="mt-[24px] text-[13px] font-semibold text-ink">{t('Work links (optional)')}</p>
      {draft.links.map((link, index) => (
        <div key={`link-${index}`} className="flex items-center gap-[8px]">
          <div className="min-w-0 flex-1">
            <OrderField icon={Link01Icon}>
              <input
                value={link}
                onChange={(event) => setLink(index, event.target.value)}
                maxLength={300}
                inputMode="url"
                aria-label={`${t('Link')} ${index + 1}`}
                placeholder={t('https://...')}
                className={fieldControlClass}
              />
            </OrderField>
          </div>
          {draft.links.length > 1 && (
            <button
              type="button"
              onClick={() => removeLink(index)}
              aria-label={`${t('Remove link')} ${index + 1}`}
              className="mt-[10px] shrink-0 cursor-pointer rounded-full p-[6px] text-[#d64545] hover:bg-[#fdecec]"
            >
              <HugeiconsIcon icon={Delete02Icon} size={16} />
            </button>
          )}
        </div>
      ))}
      {draft.links.length < MAX_LINKS && (
        <button
          type="button"
          onClick={addLink}
          className="mt-[10px] flex h-[40px] w-fit cursor-pointer items-center gap-[6px] rounded-[10px] border border-chip bg-white px-[16px] text-[14px] font-semibold text-ink hover:bg-surface"
        >
          <HugeiconsIcon icon={PlusSignIcon} size={16} />
          {t('Add a link')}
        </button>
      )}

      <p className="mt-[24px] text-[13px] font-semibold text-ink">{t('CV — a link or a file')}</p>
      <OrderField icon={Link01Icon}>
        <input
          value={draft.cvLink}
          onChange={(event) => setDraft({ cvLink: event.target.value })}
          maxLength={300}
          inputMode="url"
          aria-label={t('CV link')}
          placeholder={t('CV link')}
          className={fieldControlClass}
        />
      </OrderField>
      <label className="mt-[10px] flex h-[44px] w-full cursor-pointer items-center gap-[8px] rounded-[10px] border border-chip bg-white px-[12px] text-[14px] font-semibold text-ink hover:bg-surface">
        <HugeiconsIcon icon={File01Icon} size={18} className="shrink-0" />
        <span className="min-w-0 truncate">
          {isUploadingCv ? t('Uploading...') : draft.cvFileKey ? t('CV uploaded — tap to change') : t('Upload a CV (max 5MB)')}
        </span>
        <input
          type="file"
          accept="application/pdf,image/jpeg,image/png,image/webp"
          className="hidden"
          onChange={(event) => {
            const file = event.target.files?.[0];
            event.target.value = '';
            if (file) void pickCv(file);
          }}
        />
      </label>
      {draft.cvFileKey && (
        <button type="button" onClick={() => setDraft({ cvFileKey: '' })} className="mt-[6px] cursor-pointer text-[12px] font-semibold text-[#d64545] hover:underline">
          {t('Remove the uploaded CV')}
        </button>
      )}

    </>
  );
}
