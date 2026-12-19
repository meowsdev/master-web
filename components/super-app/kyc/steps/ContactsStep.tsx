'use client';

import { HugeiconsIcon } from '@hugeicons/react';
import { Call02Icon, Delete02Icon, PlusSignIcon, UserIcon } from '@hugeicons/core-free-icons';
import { OrderField, OrderSelect, fieldControlClass } from '@/components/modals/place-order/OrderField';
import { EmergencyContact } from '@/services/partner-kyc.service';
import { EMPTY_CONTACT, RELATIONS, STEP_NUMBERS, StepProps, isBdMobile } from '../kyc-draft';
import { useT } from '@/lib/i18n';

/* Step 4: two or three family numbers, then a last look at everything before it is sent. */
export function ContactsStep({ draft, setDraft }: StepProps) {
  const t = useT();
  const setContact = (index: number, change: Partial<EmergencyContact>) =>
    setDraft({ contacts: draft.contacts.map((contact, i) => (i === index ? { ...contact, ...change } : contact)) });


  return (
    <>
      {draft.contacts.map((contact, index) => (
        <div key={index} className="mt-[10px] rounded-[12px] border border-line bg-white px-[12px] pb-[12px]">
          <div className="flex items-center justify-between pt-[10px]">
            <span className="text-[13px] font-semibold text-ink">{t('Contact')} {STEP_NUMBERS[index]}</span>
            {draft.contacts.length > 2 && (
              <button type="button" onClick={() => setDraft({ contacts: draft.contacts.filter((_, i) => i !== index) })} aria-label={t('Delete')} className="cursor-pointer text-muted hover:text-[#d64545]">
                <HugeiconsIcon icon={Delete02Icon} size={18} />
              </button>
            )}
          </div>
          <OrderField icon={UserIcon}>
            <input value={contact.name} onChange={(event) => setContact(index, { name: event.target.value })} maxLength={60} placeholder={t('Name')} className={fieldControlClass} />
          </OrderField>
          <OrderSelect icon={UserIcon} placeholder={t('Relation')} value={contact.relation} options={RELATIONS.map((relation) => ({ value: relation, label: relation }))} onChange={(value) => setContact(index, { relation: value })} />
          <OrderField icon={Call02Icon}>
            <input value={contact.phone} onChange={(event) => setContact(index, { phone: event.target.value })} inputMode="tel" maxLength={16} placeholder={t('Mobile number (01XXXXXXXXX)')} className={fieldControlClass} />
          </OrderField>
          {contact.phone.trim() !== '' && !isBdMobile(contact.phone) && <p className="mt-[4px] text-[12px] font-medium text-[#d64545]">{t('Write a valid mobile number.')}</p>}
        </div>
      ))}
      {draft.contacts.length < 3 && (
        <button type="button" onClick={() => setDraft({ contacts: [...draft.contacts, EMPTY_CONTACT] })} className="mt-[10px] flex cursor-pointer items-center gap-[6px] text-[14px] font-semibold text-primary">
          <HugeiconsIcon icon={PlusSignIcon} size={16} strokeWidth={2.5} />
          {t('Add another number')}
        </button>
      )}


    </>
  );
}
