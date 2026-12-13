import { HugeiconsIcon, IconSvgElement } from '@hugeicons/react';
import { CreditCardIcon, Invoice01Icon, Money01Icon, UserIcon, Wallet01Icon } from '@hugeicons/core-free-icons';
import { formatTaka } from '@/components/modals/place-order/format-taka';
import { Order } from '@/types/order.types';

function Line({ icon, children }: { icon: IconSvgElement; children: React.ReactNode }) {
  return (
    <li className="flex items-center gap-[10px] text-[14px] font-semibold text-ink">
      <HugeiconsIcon icon={icon} size={18} className="shrink-0" />
      <span className="min-w-0 [overflow-wrap:anywhere]">{children}</span>
    </li>
  );
}

const METHOD_LABEL: Record<string, string> = { CASH: 'Cash', BKASH: 'Online (bKash)', NAGAD: 'Online (Nagad)', CARD: 'Online (Card)', ONLINE: 'Online' };

/*
 * What was paid, and how much of it was tip. The client and the partner see the same figures:
 * the bill, the tip and the total, so neither has to work them out. The client's own card is the
 * mint bubble on the right; the partner's is the white incoming card on the left.
 */
export function PaymentSummaryCard({ order, viewer }: { order: Order; viewer: 'CLIENT' | 'PARTNER' | 'ADMIN' }) {
  const payment = order.paymentAndTip;
  if (!payment) return null;

  const billAmount = Number(payment.serviceAmountPaid);
  const tipAmount = Number(payment.tipAmount);
  // The advance was paid earlier, so the last payment is the bill minus it, plus any tip.
  const advanceAmount = (order.advancePayments ?? []).reduce((sum, advance) => sum + Number(advance.amount), 0);
  const totalPaid = billAmount - advanceAmount + tipAmount;
  const isMine = viewer === 'CLIENT';
  // Cash goes to the partner, so the platform's share becomes their due. Online money reaches the platform first.
  const companyShare = Number(order.adminCommission);
  const partnerOwesCompany = viewer !== 'CLIENT' && payment.paymentMode === 'CASH' && companyShare > 0;

  return (
    <article className={`w-full max-w-[460px] rounded-[16px] p-[16px] text-ink ${isMine ? 'ml-auto bg-secondary' : 'bg-white shadow-sm'}`}>
<<<<<<< Updated upstream
      <h3 className="text-[14px] font-semibold">{isMine ? 'সার্ভিস সফলভাবে সম্পন্ন হয়েছে!' : 'ক্লায়েন্টের পেমেন্ট সম্পন্ন হয়েছে'}</h3>

      <ul className="mt-[14px] flex flex-col gap-[12px]">
        <Line icon={Invoice01Icon}>সার্ভিস ও পার্টস খরচ: {formatTaka(billAmount)}</Line>
        {advanceAmount > 0 && <Line icon={Wallet01Icon}>অগ্রিম পরিশোধ (আগেই দেওয়া): −{formatTaka(advanceAmount)}</Line>}
        <Line icon={UserIcon}>টিপস: {tipAmount > 0 ? formatTaka(tipAmount) : 'নেই'}</Line>
        <Line icon={Wallet01Icon}>{advanceAmount > 0 ? 'শেষ পেমেন্ট' : 'মোট পেমেন্ট'}: {formatTaka(totalPaid)}</Line>
        <Line icon={CreditCardIcon}>পেমেন্ট পদ্ধতি: {METHOD_LABEL[payment.paymentMode] ?? payment.paymentMode}</Line>
        {partnerOwesCompany && <Line icon={Money01Icon}>{viewer === 'ADMIN' ? 'কোম্পানির পাওনা (পার্টনারের ডিউ)' : 'কোম্পানিকে দিতে হবে'}: {formatTaka(companyShare)}</Line>}
      </ul>

      {partnerOwesCompany && viewer === 'PARTNER' && (
        <p className="mt-[10px] text-[12px] font-medium text-muted">ক্যাশ আপনি পেয়েছেন, তাই এই পরিমাণ আপনার প্রোফাইলের ডিউতে যোগ হয়েছে। Pay Now দিয়ে কোম্পানিকে পরিশোধ করুন।</p>
=======
      <h3 className="text-[14px] font-semibold">{isMine ? 'The service is complete!' : 'The client’s payment is complete'}</h3>

      <ul className="mt-[14px] flex flex-col gap-[12px]">
        <Line icon={Invoice01Icon}>Service and parts: {formatTaka(billAmount)}</Line>
        {advanceAmount > 0 && <Line icon={Wallet01Icon}>Advance (already paid): −{formatTaka(advanceAmount)}</Line>}
        <Line icon={UserIcon}>Tip: {tipAmount > 0 ? formatTaka(tipAmount) : 'none'}</Line>
        <Line icon={Wallet01Icon}>{advanceAmount > 0 ? 'Final payment' : 'Total payment'}: {formatTaka(totalPaid)}</Line>
        <Line icon={CreditCardIcon}>Paid by: {METHOD_LABEL[payment.paymentMode] ?? payment.paymentMode}</Line>
        {partnerOwesCompany && <Line icon={Money01Icon}>{viewer === 'ADMIN' ? 'Owed to the company (the partner’s due)' : 'To pay the company'}: {formatTaka(companyShare)}</Line>}
      </ul>

      {partnerOwesCompany && viewer === 'PARTNER' && (
        <p className="mt-[10px] text-[12px] font-medium text-muted">You took the cash, so this amount was added to your profile’s due. Pay the company with Pay Now.</p>
>>>>>>> Stashed changes
      )}

      <footer className="mt-[16px] flex justify-end">
        <span className={`rounded-[10px] px-[16px] py-[8px] text-[15px] font-semibold text-muted ${isMine ? 'bg-white shadow-[0_2px_8px_rgba(0,0,0,0.12)]' : 'bg-surface'}`}>
          {isMine ? 'Paid' : 'Received'}- {formatTaka(totalPaid)}
        </span>
      </footer>
    </article>
  );
}
