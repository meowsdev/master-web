'use client';

import { useState } from 'react';
import { isValidPhoneNumber } from 'react-phone-number-input/mobile';
import { UserIcon } from '@hugeicons/core-free-icons';
import { PhoneNumberField } from '@/components/modals/auth/PhoneNumberField';
import { OrderField, fieldControlClass } from '@/components/modals/place-order/OrderField';
import { useAddTeamSpecialist } from '@/hooks/usePartnerTeam';

/*
 * "Add worker": a partner adds a specialist to their own team with a name and phone number. The same form
 * sits in Assign Worker and in the Team panel. The backend refuses a number with another role or a
 * specialist who already works for another partner.
 */
export function AddSpecialistForm({ userId, onDone, onCancel }: { userId: string; onDone?: () => void; onCancel?: () => void }) {
  const [phone, setPhone] = useState('');
  const [name, setName] = useState('');
  const add = useAddTeamSpecialist(userId, () => {
    setPhone('');
    setName('');
    onDone?.();
  });

  const isPhoneReady = phone !== '' && isValidPhoneNumber(phone);
  const isReady = isPhoneReady && name.trim().length > 0;

  return (
    <div className="rounded-[12px] border border-line bg-white p-[14px]">
<<<<<<< Updated upstream
      <p className="mb-[8px] text-[14px] font-semibold text-ink">নতুন স্পেশালিস্ট যোগ করুন</p>
      <p className="mb-[8px] text-[12px] font-medium leading-relaxed text-muted">
        এই নম্বর দিয়েই স্পেশালিস্ট অ্যাপে লগইন করবে। যোগ করার পর তাকে যেকোনো অর্ডারে assign করতে পারবেন।
=======
      <p className="mb-[8px] text-[14px] font-semibold text-ink">Add a new specialist</p>
      <p className="mb-[8px] text-[12px] font-medium leading-relaxed text-muted">
        The specialist logs into the app with this number. Once added, you can assign them to any order.
>>>>>>> Stashed changes
      </p>
      <PhoneNumberField value={phone} onChange={setPhone} />
      <OrderField icon={UserIcon}>
        <input value={name} onChange={(event) => setName(event.target.value)} maxLength={100} placeholder="Name" className={fieldControlClass} />
      </OrderField>

      <div className="mt-[16px] flex items-center justify-center gap-[10px]">
        <button
          type="button"
          disabled={!isReady || add.isPending}
          onClick={() => add.mutate({ mobileNumber: phone, name: name.trim() })}
          className="cursor-pointer rounded-[8px] bg-primary px-[20px] py-[8px] text-[14px] font-semibold text-white transition-colors hover:bg-primary/90 disabled:cursor-not-allowed disabled:bg-primary-disabled"
        >
          {add.isPending ? 'Adding...' : 'Add'}
        </button>
        {onCancel && (
          <button type="button" onClick={onCancel} className="cursor-pointer rounded-[8px] px-[16px] py-[8px] text-[14px] font-semibold text-muted hover:bg-surface">
            Cancel
          </button>
        )}
      </div>
    </div>
  );
}
