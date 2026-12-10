'use client';

import { ChangeEvent, useRef, useState } from 'react';
import { HugeiconsIcon } from '@hugeicons/react';
import { Alert02Icon, CheckmarkCircle02Icon, Clock01Icon, Copy01Icon, Image01Icon } from '@hugeicons/core-free-icons';
import { toast } from 'sonner';
import { formatTaka } from '@/components/modals/place-order/format-taka';
import { Skeleton } from '@/components/ui/Skeleton';
import { useBkashNumber, useMyManualPayments, useSubmitManualPayment } from '@/hooks/useManualPayment';
import { ManualPaymentPurpose, manualPaymentService, MyManualPayment } from '@/services/manual-payment.service';

/** bKash's own pink, allowed for payment brand marks (master-web/CLAUDE.md). */
const BKASH = '#e2136e';

interface BkashManualPayProps {
  purpose: ManualPaymentPurpose;
  /** The order the money is for; left out for a provider's due. */
  orderId?: string;
  /** The bill part to send. */
  amount: number;
  /** A tip sent with it (order completion only). */
  tipAmount?: number;
  /** Shown on the button, e.g. "Pay ৳4,500". Defaults to the total. */
  submitLabel?: string;
  onDone?: () => void;
}

/** The newest payment of this purpose for this order; that is the one whose answer matters. */
function latestFor(payments: MyManualPayment[] | undefined, purpose: ManualPaymentPurpose, orderId?: string) {
  return (payments ?? []).find((payment) => payment.purpose === purpose && (orderId ? payment.orderId === orderId : !payment.orderId));
}

/*
 * bKash Personal "send money", by hand (owner, 2026-12-11). Every online payment in the app is this one card:
 * the company's number is shown at all times, the payer sends the money there, then gives the number they sent
 * from, the TrxID and the screenshot. Nothing is paid yet: the office checks the bKash account and approves it,
 * and only then does the order complete / the due drop. Cash keeps its own path and never comes here.
 */
export function BkashManualPay({ purpose, orderId, amount, tipAmount = 0, submitLabel, onDone }: BkashManualPayProps) {
  const total = amount + tipAmount;
  const { data: bkashNumber, isLoading: isNumberLoading } = useBkashNumber();
  const { data: myPayments } = useMyManualPayments(orderId);
  const latest = latestFor(myPayments, purpose, orderId);

  const [senderNumber, setSenderNumber] = useState('');
  const [transactionId, setTransactionId] = useState('');
  const [screenshotUrl, setScreenshotUrl] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const submit = useSubmitManualPayment(orderId, () => {
    setSenderNumber('');
    setTransactionId('');
    setScreenshotUrl('');
    onDone?.();
  });

  const isSenderValid = /^01\d{9}$/.test(senderNumber);
  const canSubmit = isSenderValid && transactionId.trim().length >= 4 && Boolean(screenshotUrl) && !isUploading && !submit.isPending;

  const pickScreenshot = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setIsUploading(true);
    try {
      setScreenshotUrl(await manualPaymentService.uploadScreenshot(file));
    } catch {
      toast.error('স্ক্রিনশটটি আপলোড করা যায়নি। আবার চেষ্টা করুন।');
    } finally {
      setIsUploading(false);
    }
  };

  const copyNumber = async () => {
    if (!bkashNumber) return;
    try {
      await navigator.clipboard.writeText(bkashNumber);
      toast.success('নাম্বারটি কপি হয়েছে');
    } catch {
      toast.error('কপি করা যায়নি, নাম্বারটি লিখে নিন।');
    }
  };

  // Already sent and waiting: nothing to fill in, only the word that the office is checking it.
  if (latest?.status === 'PENDING') {
    return (
      <div className="rounded-[14px] border border-line bg-white p-[14px]">
        <p className="flex items-center gap-[8px] text-[14px] font-semibold text-[#b7791f]">
          <HugeiconsIcon icon={Clock01Icon} size={18} strokeWidth={1.8} />
          পেমেন্ট যাচাই করা হচ্ছে
        </p>
        <p className="mt-[6px] text-[12px] font-medium leading-relaxed text-muted">
          {formatTaka(Number(latest.amount) + Number(latest.tipAmount))} · TrxID {latest.transactionId}
          <br />
          অফিস বিকাশ অ্যাকাউন্ট দেখে নিশ্চিত করলে পেমেন্টটি সম্পন্ন হবে।
        </p>
      </div>
    );
  }

  return (
    <div className="rounded-[14px] border border-line bg-white p-[14px]">
      {/* The number is on screen the whole time, so it is never guessed from memory. */}
      <p className="text-[12px] font-semibold tracking-[0.2px]" style={{ color: BKASH }}>
        bKash Personal · Send Money
      </p>
      <div className="mt-[6px] flex items-center justify-between gap-[10px]">
        {isNumberLoading || !bkashNumber ? (
          <Skeleton className="h-[26px] w-[150px]" />
        ) : (
          <span className="text-[22px] font-semibold tracking-[0.5px] text-ink">{bkashNumber}</span>
        )}
        <button
          type="button"
          onClick={copyNumber}
          disabled={!bkashNumber}
          className="flex h-[34px] shrink-0 cursor-pointer items-center gap-[6px] rounded-[10px] border border-chip bg-white px-[12px] text-[13px] font-semibold text-ink disabled:cursor-not-allowed disabled:text-faint"
        >
          <HugeiconsIcon icon={Copy01Icon} size={16} strokeWidth={1.8} />
          কপি
        </button>
      </div>
      <p className="mt-[8px] text-[13px] font-semibold text-ink">
        পাঠাতে হবে: <span className="text-primary">{formatTaka(total)}</span>
        {tipAmount > 0 && <span className="font-medium text-muted"> (বিল {formatTaka(amount)} + টিপস {formatTaka(tipAmount)})</span>}
      </p>
      <p className="mt-[4px] text-[12px] font-medium leading-relaxed text-muted">
        উপরের নাম্বারে বিকাশ <b>Send Money</b> করুন, তারপর নিচে ট্রানজ্যাকশন আইডি ও স্ক্রিনশট দিন। অফিস যাচাই করে
        নিশ্চিত করলেই পেমেন্ট সম্পন্ন হবে।
      </p>

      {latest?.status === 'REJECTED' && (
        <p className="mt-[10px] flex items-start gap-[6px] rounded-[10px] bg-[#fdecec] p-[10px] text-[12px] font-medium text-[#d64545]">
          <HugeiconsIcon icon={Alert02Icon} size={16} strokeWidth={1.8} className="mt-[1px] shrink-0" />
          <span>আগের পেমেন্টটি গ্রহণ করা হয়নি{latest.reviewNote ? `: ${latest.reviewNote}` : '।'} আবার চেষ্টা করুন।</span>
        </p>
      )}

      <div className="mt-[14px] flex flex-col gap-[10px]">
        <label className="flex flex-col gap-[4px]">
          <span className="text-[12px] font-semibold text-muted">যে নাম্বার থেকে পাঠিয়েছেন</span>
          <input
            inputMode="numeric"
            value={senderNumber}
            onChange={(event) => setSenderNumber(event.target.value.replace(/\D/g, '').slice(0, 11))}
            placeholder="01XXXXXXXXX"
            className="h-[40px] rounded-[10px] border border-line bg-white px-[12px] text-[14px] font-medium text-ink outline-none focus:border-primary"
          />
        </label>
        <label className="flex flex-col gap-[4px]">
          <span className="text-[12px] font-semibold text-muted">ট্রানজ্যাকশন আইডি (TrxID)</span>
          <input
            value={transactionId}
            onChange={(event) => setTransactionId(event.target.value.toUpperCase().replace(/\s/g, '').slice(0, 40))}
            placeholder="যেমন: CL7A4B2XYZ"
            className="h-[40px] rounded-[10px] border border-line bg-white px-[12px] text-[14px] font-medium tracking-[0.5px] text-ink outline-none focus:border-primary"
          />
        </label>

        <input ref={fileRef} type="file" accept="image/*" onChange={pickScreenshot} className="hidden" />
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          disabled={isUploading}
          className="flex h-[40px] cursor-pointer items-center justify-center gap-[8px] rounded-[10px] border border-chip bg-white px-[14px] text-[14px] font-semibold text-ink disabled:cursor-not-allowed disabled:text-faint"
        >
          <HugeiconsIcon icon={screenshotUrl ? CheckmarkCircle02Icon : Image01Icon} size={18} strokeWidth={1.8} className={screenshotUrl ? 'text-primary' : ''} />
          {isUploading ? 'আপলোড হচ্ছে...' : screenshotUrl ? 'স্ক্রিনশট যোগ হয়েছে · বদলান' : 'পেমেন্টের স্ক্রিনশট দিন'}
        </button>
        {screenshotUrl && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={screenshotUrl} alt="পেমেন্টের স্ক্রিনশট" className="max-h-[180px] w-full rounded-[10px] border border-line object-contain" />
        )}
      </div>

      <button
        type="button"
        disabled={!canSubmit}
        onClick={() =>
          submit.mutate({
            purpose,
            ...(orderId ? { orderId } : {}),
            amount,
            ...(tipAmount > 0 ? { tipAmount } : {}),
            senderNumber,
            transactionId: transactionId.trim(),
            screenshotUrl,
          })
        }
        className="btn-solid-ink mt-[14px] h-[40px] w-full cursor-pointer rounded-[10px] bg-ink text-[14px] font-semibold text-white disabled:cursor-not-allowed disabled:bg-ink/30"
      >
        {submit.isPending ? 'পাঠানো হচ্ছে...' : (submitLabel ?? `${formatTaka(total)} পাঠিয়েছি`)}
      </button>
      {!canSubmit && !submit.isPending && (
        <p className="mt-[6px] text-center text-[11px] font-medium text-muted">নাম্বার, ট্রানজ্যাকশন আইডি ও স্ক্রিনশট — তিনটিই দিতে হবে।</p>
      )}
    </div>
  );
}
