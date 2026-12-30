'use client';

import { HugeiconsIcon } from '@hugeicons/react';
import { Call02Icon, Home01Icon, Location01Icon, LockIcon, UserIcon } from '@hugeicons/core-free-icons';
import { OrderField, OrderSelect, fieldControlClass } from '@/components/modals/place-order/OrderField';
import { useLocationOptions } from '@/hooks/useLocationOptions';
import { GENDERS, StepProps } from '../kyc-draft';
import { useT } from '@/lib/i18n';

/* Step 1: who they are, and the address written on their NID. */
export function PersonalStep({ draft, setDraft }: StepProps) {
  const t = useT();
  const { districts, upazilas } = useLocationOptions(draft.districtId);
  return (
    <>
      <OrderField icon={UserIcon}>
        <input value={draft.fullName} onChange={(event) => setDraft({ fullName: event.target.value })} maxLength={100} placeholder={t('Full name (as on NID)')} className={fieldControlClass} />
      </OrderField>
      <OrderField icon={UserIcon}>
        <input value={draft.fatherName} onChange={(event) => setDraft({ fatherName: event.target.value })} maxLength={100} placeholder={t("Father's name")} className={fieldControlClass} />
      </OrderField>
      <OrderField icon={UserIcon}>
        <input value={draft.motherName} onChange={(event) => setDraft({ motherName: event.target.value })} maxLength={100} placeholder={t("Mother's name")} className={fieldControlClass} />
      </OrderField>
      <OrderField icon={Call02Icon}>
        {/* The login number: it identifies the account (and every role on it), so it cannot be changed here.
            The office types it once, before the form opens, when it is making the account (owner, 2026-12-30). */}
        <input value={draft.contactPhone} readOnly aria-readonly="true" aria-label={t('Phone number')} className={`${fieldControlClass} cursor-not-allowed text-muted`} />
        <HugeiconsIcon icon={LockIcon} size={16} className="shrink-0 text-muted" />
      </OrderField>
      <p className="mt-[6px] text-[12px] font-medium text-muted">{t('Login number, cannot be changed')}</p>

      <p className="mt-[28px] text-[13px] font-semibold text-ink">{t('Gender')}</p>
      <div className="mt-[8px] flex gap-[8px]" role="radiogroup" aria-label={t('Gender')}>
        {GENDERS.map((gender) => (
          <button
            key={gender.value}
            type="button"
            role="radio"
            aria-checked={draft.gender === gender.value}
            onClick={() => setDraft({ gender: gender.value })}
            className={`h-[36px] flex-1 cursor-pointer rounded-[20px] border text-[14px] font-semibold transition-colors ${draft.gender === gender.value ? 'border-secondary bg-secondary text-ink' : 'border-chip text-muted hover:text-ink'}`}
          >
            {t(gender.label)}
          </button>
        ))}
      </div>

      <p className="mt-[28px] text-[13px] font-semibold text-ink">{t('Address (as on NID)')}</p>
      <OrderSelect
        icon={Location01Icon}
        placeholder={t('District')}
        value={draft.districtId ? String(draft.districtId) : ''}
        options={districts.map((item) => ({ value: String(item.id), label: item.name }))}
        onChange={(value) => setDraft({ districtId: value ? Number(value) : null, upazilaId: null })}
      />
      <OrderSelect
        icon={Location01Icon}
        placeholder={t('Upazila')}
        value={draft.upazilaId ? String(draft.upazilaId) : ''}
        disabled={!draft.districtId}
        options={upazilas.map((item) => ({ value: String(item.id), label: item.name }))}
        onChange={(value) => setDraft({ upazilaId: value ? Number(value) : null })}
      />
      <OrderField icon={Location01Icon}>
        <input value={draft.postCode} onChange={(event) => setDraft({ postCode: event.target.value.replace(/\D/g, '').slice(0, 4) })} inputMode="numeric" placeholder={t('Post code')} className={fieldControlClass} />
      </OrderField>
      <OrderField icon={Home01Icon}>
        <input value={draft.addressDetail} onChange={(event) => setDraft({ addressDetail: event.target.value })} maxLength={300} placeholder={t('Village, road, house')} className={fieldControlClass} />
      </OrderField>
    </>
  );
}
