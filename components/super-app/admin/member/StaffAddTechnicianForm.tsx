'use client';

import { useState } from 'react';
import { isValidPhoneNumber } from 'react-phone-number-input/mobile';
import { UserIcon } from '@hugeicons/core-free-icons';
import { PhoneNumberField } from '@/components/modals/auth/PhoneNumberField';
import { OrderField, fieldControlClass } from '@/components/modals/place-order/OrderField';
import { useAddProviderTechnician } from '@/hooks/useAdminMember';

/*
 * Staff add a technician to a provider's team from the provider's details (owner, 2026-12-09: every office staff).
 * The same rules as the provider's own "Add worker": a number with another role, or a technician who already works
 * for another provider, is refused by the backend.
 */
export function StaffAddTechnicianForm({ adminId, providerUserId, onClose }: { adminId: string; providerUserId: string; onClose: () => void }) {
  const [phone, setPhone] = useState('');
  const [name, setName] = useState('');
  const add = useAddProviderTechnician(adminId, providerUserId, onClose);
  const isReady = phone !== '' && isValidPhoneNumber(phone) && name.trim().length > 0;

  return (
    <div className="mb-[10px] rounded-[12px] border border-line bg-white p-[12px]">
      <p className="mb-[8px] text-[14px] font-semibold text-ink">নতুন টেকনিশিয়ান</p>
      <PhoneNumberField value={phone} onChange={setPhone} />
      <OrderField icon={UserIcon}>
        <input value={name} onChange={(event) => setName(event.target.value)} maxLength={100} placeholder="নাম" className={fieldControlClass} />
      </OrderField>
      <div className="mt-[12px] flex gap-[8px]">
        <button
          type="button"
          disabled={!isReady || add.isPending}
          onClick={() => add.mutate({ mobileNumber: phone, name: name.trim() })}
          className="h-[40px] flex-1 cursor-pointer rounded-[10px] bg-primary text-[14px] font-semibold text-white hover:bg-primary/90 disabled:cursor-not-allowed disabled:bg-primary-disabled"
        >
          {add.isPending ? 'যোগ হচ্ছে...' : 'যোগ করুন'}
        </button>
        <button type="button" onClick={onClose} className="h-[40px] cursor-pointer rounded-[10px] border border-chip bg-white px-[16px] text-[14px] font-semibold text-ink">
          বাতিল
        </button>
      </div>
    </div>
  );
}
