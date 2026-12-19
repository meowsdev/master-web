'use client';

import { useState } from 'react';
import { useT } from '@/lib/i18n';
import { useMutation, useQuery } from '@tanstack/react-query';
import { toast } from 'sonner';
import { HugeiconsIcon } from '@hugeicons/react';
import { CreditCardIcon, SmartPhone01Icon } from '@hugeicons/core-free-icons';
import { formatTaka } from '@/components/modals/place-order/format-taka';
import { ManualPaymentPurpose } from '@/services/manual-payment.service';
import { PAYMENT_GATEWAY_ON_KEY, paymentGatewayService } from '@/services/payment-gateway.service';
import { BkashManualPay, useIsManualPaymentPending } from './BkashManualPay';

/** bKash's own pink, allowed for payment brand marks (master-web/CLAUDE.md). */
const BKASH = '#e2136e';

type PayMethod = 'ONLINE' | 'MANUAL';

interface PaymentMethodsProps {
  purpose: ManualPaymentPurpose;
  orderId?: string;
  amount: number;
  tipAmount?: number;
  /** Shown on the manual form's own button. */
  submitLabel?: string;
  onDone?: () => void;
}

/*
 * Each brand mark, described by what is actually inside its file.
 *
 * Measured from the files, not guessed: bKash's 600x600 PNG holds its wordmark in a 540x238 band with 181px of
 * empty canvas above and below it, so asking for a 20px-tall picture drew an 8px-tall logo and nobody could tell
 * what it was (owner, 2026-12-19). Both marks are now sized by the height of their *lettering*, and the empty
 * canvas around it is cropped away.
 */
const MARKS = {
  sslcommerz: {
    src: '/payment/sslcommerz-logo.png',
    canvas: { width: 800, height: 153 },
    ink: { x: 0, y: 0, width: 800, height: 153 },
  },
  bkash: {
    src: '/payment/bkash-logo.png',
    canvas: { width: 600, height: 600 },
    ink: { x: 30, y: 181, width: 540, height: 238 },
  },
} as const;

type BrandMarkSpec = (typeof MARKS)[keyof typeof MARKS];

const METHODS: ReadonlyArray<{
  id: PayMethod;
  /** Read out for screen readers and used if the picture cannot be loaded. */
  label: string;
  mark: BrandMarkSpec;
  /** How tall this mark's lettering is drawn. A long wordmark needs less height to stay readable than a short one. */
  inkHeight: number;
  color: string;
  /** What the mark does not say by itself. The SSLCommerz mark is the whole name, so it needs nothing. */
  suffix?: string;
  note: string;
}> = [
  {
    id: 'ONLINE',
    label: 'SSLCommerz',
    mark: MARKS.sslcommerz,
    inkHeight: 24,
    color: '#202939',
    note: 'Card, bKash, Nagad or bank. Counted at once.',
  },
  {
    id: 'MANUAL',
    label: 'bKash Send Money',
    mark: MARKS.bkash,
    inkHeight: 22,
    color: BKASH,
    suffix: 'Send Money',
    note: 'Send money, then give the TrxID and a screenshot. The office checks it.',
  },
];

/*
 * How the client pays (owner, 2026-12-17): the two ways side by side, each with its own mark and name, and one
 * Proceed button under them. SSLCommerz takes them to its payment page; bKash Send Money opens the form where the
 * transaction ID and the screenshot are given, exactly as before.
 *
 * Only one way is offered when the other cannot be used: the gateway's credentials are not in place, or the money
 * is a partner's due (not online yet). The payer then sees the bKash form straight away, as they always did.
 */
export function PaymentMethods({ purpose, orderId, amount, tipAmount = 0, submitLabel, onDone }: PaymentMethodsProps) {
  const t = useT();
  const total = amount + tipAmount;
  const { data: isGatewayOn } = useQuery({
    queryKey: PAYMENT_GATEWAY_ON_KEY,
    queryFn: paymentGatewayService.isOn,
    staleTime: 10 * 60 * 1000,
  });
  const isPending = useIsManualPaymentPending(purpose, orderId);
  const [method, setMethod] = useState<PayMethod>('ONLINE');
  const [isManualOpen, setIsManualOpen] = useState(false);

  const start = useMutation({
    mutationFn: () => paymentGatewayService.start(orderId!, total),
    onSuccess: ({ gatewayUrl }) => {
      // Leaving the app on purpose: the money is given on the gateway's own page.
      window.location.href = gatewayUrl;
    },
    onError: (error: unknown) => {
      const message = (error as { response?: { data?: { message?: string | string[] } } })?.response?.data?.message;
      toast.error((Array.isArray(message) ? message[0] : message) ?? t('The payment could not be started. Please try again.'));
    },
  });

  const canPayOnline = Boolean(isGatewayOn && orderId && purpose !== 'PARTNER_DUE' && total >= 1);
  const manualCard = <BkashManualPay purpose={purpose} orderId={orderId} amount={amount} tipAmount={tipAmount} submitLabel={submitLabel} onDone={onDone} />;

  // Nothing to choose: the bKash form on its own, as it has always been.
  if (!canPayOnline || isPending) return manualCard;

  if (isManualOpen) {
    return (
      <div>
        <button
          type="button"
          onClick={() => setIsManualOpen(false)}
          className="mb-[10px] h-[32px] cursor-pointer rounded-[10px] border border-chip bg-white px-[12px] text-[13px] font-semibold text-ink"
        >
          {t('Choose another way to pay')}
        </button>
        {manualCard}
      </div>
    );
  }

  return (
    <div className="rounded-[14px] border border-line bg-white p-[14px]">
      <p className="text-[13px] font-semibold text-ink">How would you like to pay {formatTaka(total)}?</p>

      {/*
        * Two rows in one panel cut by a hairline, not two pills side by side: a brand mark needs room to be read,
        * and a payment choice with a sentence of explanation each is a list to read down, not a pair of tabs.
        * Each mark sits on plain white, because a tint behind a brand's own colours muddies them.
        */}
      <div role="radiogroup" aria-label={t('Way to pay')} className="mt-[12px] overflow-hidden rounded-[12px] border border-line">
        {METHODS.map((entry, index) => {
          const isActive = entry.id === method;
          return (
            <button
              key={entry.id}
              type="button"
              role="radio"
              aria-checked={isActive}
              aria-label={t(entry.label)}
              onClick={() => setMethod(entry.id)}
              className={`flex w-full cursor-pointer items-start gap-[12px] px-[14px] py-[14px] text-left transition-colors ${
                index > 0 ? 'border-t border-line' : ''
              } ${isActive ? 'bg-surface' : 'bg-white hover:bg-surface/60'}`}
            >
              <span
                aria-hidden
                className={`mt-[3px] flex size-[18px] shrink-0 items-center justify-center rounded-full border transition-colors ${
                  isActive ? 'border-primary' : 'border-chip'
                }`}
              >
                {isActive && <span className="size-[10px] rounded-full bg-primary" />}
              </span>
              <span className="flex min-w-0 flex-1 flex-col gap-[6px]">
                <span className="flex flex-wrap items-center gap-x-[8px] gap-y-[4px]">
                  <BrandMark entry={entry} />
                  {entry.suffix && <span className="text-[14px] font-semibold text-ink">{t(entry.suffix)}</span>}
                </span>
                <span className="text-[12px] font-normal leading-relaxed text-muted">{t(entry.note)}</span>
              </span>
            </button>
          );
        })}
      </div>

      <button
        type="button"
        disabled={start.isPending}
        onClick={() => (method === 'ONLINE' ? start.mutate() : setIsManualOpen(true))}
        className="btn-solid-ink mt-[14px] h-[40px] w-full cursor-pointer rounded-[10px] bg-ink text-[14px] font-semibold text-white disabled:cursor-not-allowed disabled:opacity-70"
      >
        {start.isPending ? t('Opening the payment page...') : t('Proceed')}
      </button>
    </div>
  );
}

/*
 * One brand's own mark, drawn at the size its lettering should be.
 *
 * The picture is scaled so its ink box is `inkHeight` tall, then shifted so only that box shows: a file with empty
 * canvas around its logo (bKash's) would otherwise draw a tiny logo in a big transparent square. Until a mark's
 * file is in public/payment, the brand's sign stands in for it (CLAUDE.md), so the choice is never broken by a
 * missing file.
 */
function BrandMark({ entry }: { entry: (typeof METHODS)[number] }) {
  const [hasFailed, setHasFailed] = useState(false);
  const { mark, inkHeight, color, label, id } = entry;
  if (hasFailed) {
    return (
      <span className="flex items-center gap-[6px] text-[14px] font-semibold" style={{ color }}>
        <HugeiconsIcon icon={id === 'ONLINE' ? CreditCardIcon : SmartPhone01Icon} size={18} strokeWidth={1.8} />
        {label}
      </span>
    );
  }
  const scale = inkHeight / mark.ink.height;
  return (
    <span
      className="relative block shrink-0 overflow-hidden"
      style={{ width: mark.ink.width * scale, height: inkHeight }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- a payment brand's own mark, kept as a file in public/ */}
      <img
        src={mark.src}
        alt=""
        onError={() => setHasFailed(true)}
        className="max-w-none"
        style={{
          width: mark.canvas.width * scale,
          height: mark.canvas.height * scale,
          marginLeft: -mark.ink.x * scale,
          marginTop: -mark.ink.y * scale,
        }}
      />
    </span>
  );
}
