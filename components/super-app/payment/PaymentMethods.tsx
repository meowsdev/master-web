'use client';

import { useState } from 'react';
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

const METHODS: ReadonlyArray<{ id: PayMethod; label: string; logo: string; color: string; note: string }> = [
  {
    id: 'ONLINE',
    label: 'SSLCommerz',
    logo: '/payment/sslcommerz.png',
    color: '#202939',
    note: 'Card, bKash, Nagad or bank on a secure payment page. It is counted the moment it goes through.',
  },
  {
    id: 'MANUAL',
    label: 'bKash Send Money',
    logo: '/payment/bkash.png',
    color: BKASH,
    note: 'Send the money to our bKash number yourself, then give the transaction ID and a screenshot. The office checks it.',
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
      toast.error((Array.isArray(message) ? message[0] : message) ?? 'The payment could not be started. Please try again.');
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
          Choose another way to pay
        </button>
        {manualCard}
      </div>
    );
  }

  const chosen = METHODS.find((entry) => entry.id === method)!;

  return (
    <div className="rounded-[14px] border border-line bg-white p-[14px]">
      <p className="text-[13px] font-semibold text-ink">How would you like to pay {formatTaka(total)}?</p>

      <div role="tablist" aria-label="Way to pay" className="mt-[10px] flex gap-[8px] rounded-[12px] bg-surface p-[6px]">
        {METHODS.map((entry) => {
          const isActive = entry.id === method;
          return (
            <button
              key={entry.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setMethod(entry.id)}
              className={`flex flex-1 cursor-pointer items-center justify-center gap-[8px] rounded-[10px] px-[10px] py-[10px] text-[13px] font-semibold transition-colors ${
                isActive ? 'gradient-frame chip-soft border-transparent text-ink' : 'text-muted hover:text-ink'
              }`}
            >
              <BrandMark logo={entry.logo} color={entry.color} isOnline={entry.id === 'ONLINE'} />
              <span className="truncate">{entry.label}</span>
            </button>
          );
        })}
      </div>

      <p className="mt-[10px] text-[12px] font-medium leading-relaxed text-muted">{chosen.note}</p>

      <button
        type="button"
        disabled={start.isPending}
        onClick={() => (method === 'ONLINE' ? start.mutate() : setIsManualOpen(true))}
        className="btn-solid-ink mt-[14px] h-[40px] w-full cursor-pointer rounded-[10px] bg-ink text-[14px] font-semibold text-white disabled:cursor-not-allowed disabled:opacity-70"
      >
        {start.isPending ? 'Opening the payment page...' : 'Proceed'}
      </button>
    </div>
  );
}

/** The payment brand's own mark; until its picture is put in public/payment, its sign stands in for it. */
function BrandMark({ logo, color, isOnline }: { logo: string; color: string; isOnline: boolean }) {
  const [hasFailed, setHasFailed] = useState(false);
  if (hasFailed) return <HugeiconsIcon icon={isOnline ? CreditCardIcon : SmartPhone01Icon} size={18} strokeWidth={1.8} style={{ color }} />;
  return (
    // eslint-disable-next-line @next/next/no-img-element -- a payment brand's own mark, kept as a file in public/
    <img src={logo} alt="" className="h-[18px] w-auto shrink-0 object-contain" onError={() => setHasFailed(true)} />
  );
}
