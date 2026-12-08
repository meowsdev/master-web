'use client';

import { useState } from 'react';
import { formatTaka } from '@/components/modals/place-order/format-taka';
import { useProviderWallet } from '@/hooks/useProviderWallet';
import { OnlinePaymentMethod } from '@/services/order-completion.service';
import { PaymentMethodPicker } from '../../order-chat/PaymentMethodPicker';

/*
 * "বকেয়া পরিশোধ": what the provider owes the platform (commission on cash jobs) and paying it, at the top of "আয়"
 * (owner, 2026-12-09: Pay Now opens this panel instead of a pop-up). The very same payment as before
 * (useProviderWallet's payDue); nothing shows when nothing is due.
 */
export function PayDueCard({ userId }: { userId: string }) {
  const { dueAmount, payDue } = useProviderWallet(userId);
  const [method, setMethod] = useState<OnlinePaymentMethod | null>(null);
  if (dueAmount <= 0) return null;

  return (
    <div className="mb-[12px] rounded-[14px] border border-line bg-white p-[16px]">
      <p className="text-[13px] font-semibold text-muted">বকেয়া (Due)</p>
      <p className="text-[26px] font-semibold tracking-[-0.5px] text-[#d64545]">{formatTaka(dueAmount)}</p>
      <p className="text-[12px] font-medium text-muted">ক্যাশ কাজের প্ল্যাটফর্ম কমিশন। পরিশোধ না করা পর্যন্ত নতুন অর্ডার নেওয়া যাবে না।</p>

      <div className="mt-[14px]">
        <PaymentMethodPicker selected={method} onSelect={setMethod} />
      </div>
      <button
        type="button"
        disabled={!method || payDue.isPending}
        onClick={() => method && payDue.mutate(method, { onSuccess: () => setMethod(null) })}
        className="btn-solid-ink mt-[12px] h-[40px] w-full cursor-pointer rounded-[10px] bg-ink text-[14px] font-semibold text-white disabled:cursor-not-allowed disabled:opacity-40"
      >
        {payDue.isPending ? 'Processing...' : `Pay ${formatTaka(dueAmount)}`}
      </button>
    </div>
  );
}
