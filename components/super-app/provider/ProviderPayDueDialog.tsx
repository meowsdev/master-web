'use client';

import { formatTaka } from '@/components/modals/place-order/format-taka';
import { BkashManualPay } from '../payment/BkashManualPay';

interface ProviderPayDueDialogProps {
  dueAmount: number;
  onClose: () => void;
}

/*
 * Small centred dialog: the provider pays what they owe the platform, by bKash send money to the company's number
 * (owner, 2026-12-11). The due drops once the office confirms the money arrived.
 */
export function ProviderPayDueDialog({ dueAmount, onClose }: ProviderPayDueDialogProps) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-[16px]">
      <div role="dialog" aria-label="Pay due" className="w-full max-w-[360px] rounded-[16px] bg-white p-[20px] text-ink shadow-xl">
        <h3 className="text-[16px] font-semibold">Pay your due</h3>
        <p className="mt-[4px] text-[13px] font-medium text-muted">Platform commission on your cash jobs.</p>

        <p className="mt-[16px] text-[26px] font-semibold">{formatTaka(dueAmount)}</p>

        <div className="mt-[16px]">
          <BkashManualPay purpose="PROVIDER_DUE" amount={dueAmount} submitLabel={`${formatTaka(dueAmount)} পাঠিয়েছি`} onDone={onClose} />
        </div>

        <div className="mt-[16px] flex justify-end">
          <button type="button" onClick={onClose} className="cursor-pointer rounded-[10px] border border-chip bg-white px-[16px] py-[10px] text-[14px] font-semibold text-ink">
            বন্ধ করুন
          </button>
        </div>
      </div>
    </div>
  );
}
