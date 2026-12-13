'use client';

import { formatTaka } from '@/components/modals/place-order/format-taka';
import { BkashManualPay } from '../payment/BkashManualPay';

interface PartnerPayDueDialogProps {
  dueAmount: number;
  onClose: () => void;
}

/*
 * Small centred dialog: the partner pays what they owe the platform, by bKash send money to the company's number
 * (owner, 2026-12-11). The due drops once the office confirms the money arrived.
 */
export function PartnerPayDueDialog({ dueAmount, onClose }: PartnerPayDueDialogProps) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-[16px]">
      <div role="dialog" aria-label="Pay due" className="w-full max-w-[360px] rounded-[16px] bg-white p-[20px] text-ink shadow-xl">
        <h3 className="text-[16px] font-semibold">Pay your due</h3>
        <p className="mt-[4px] text-[13px] font-medium text-muted">Platform commission on your cash jobs.</p>

        <p className="mt-[16px] text-[26px] font-semibold">{formatTaka(dueAmount)}</p>

        <div className="mt-[16px]">
<<<<<<< Updated upstream
          <BkashManualPay purpose="PARTNER_DUE" amount={dueAmount} submitLabel={`${formatTaka(dueAmount)} পাঠিয়েছি`} onDone={onClose} />
=======
          <BkashManualPay purpose="PARTNER_DUE" amount={dueAmount} submitLabel={`I have sent ${formatTaka(dueAmount)}`} onDone={onClose} />
>>>>>>> Stashed changes
        </div>

        <div className="mt-[16px] flex justify-end">
          <button type="button" onClick={onClose} className="cursor-pointer rounded-[10px] border border-chip bg-white px-[16px] py-[10px] text-[14px] font-semibold text-ink">
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
