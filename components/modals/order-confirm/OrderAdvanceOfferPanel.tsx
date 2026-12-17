'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { HugeiconsIcon } from '@hugeicons/react';
import { CheckmarkCircle02Icon, Wallet01Icon } from '@hugeicons/core-free-icons';
import { SidePanelShell } from '@/components/modals/SidePanelShell';
import { OrderField, fieldControlClass } from '@/components/modals/place-order/OrderField';
import { formatTaka } from '@/components/modals/place-order/format-taka';
import { LoadingState } from '@/components/ui/BrandLoader';
import { BkashManualPay } from '@/components/super-app/payment/BkashManualPay';
import { OrderConfirmNotice, orderConfirmFlowService } from '@/services/order-confirm-flow.service';

/*
 * The offer to pay something now on an order that is already placed (owner, 2026-12-17): paying early is what buys
 * the special support listed here. They may pay or skip. An order nobody has been found for yet
 * (Unassigned / Unserved) can never be paid for: the backend says so in the offer, and the panel then only shows
 * why. Opened once a visit while an order is running (OrderAdvanceReminder).
 */
export function OrderAdvanceOfferPanel({
  orderId,
  notice,
  onDone,
  isDismissible = false,
}: {
  orderId: string;
  notice: OrderConfirmNotice;
  onDone: () => void;
  /** true: a ✕ closes it, same as skipping. */
  isDismissible?: boolean;
}) {
  const { data: offer, isLoading, isError } = useQuery({
    queryKey: ['order-advance-offer', orderId],
    queryFn: () => orderConfirmFlowService.offer(orderId),
    staleTime: 0,
    retry: 1,
  });
  // null until the client changes it: the box shows what the office asks for.
  const [draft, setDraft] = useState<string | null>(null);
  const suggested = offer?.suggestedAmount ?? 0;
  const amount = draft === null ? suggested : Number(draft) || 0;
  const max = offer?.maxAmount ?? 0;
  const isAmountValid = amount >= 1 && amount <= max;

  return (
    <SidePanelShell title={notice.advanceTitle} onClose={isDismissible ? onDone : undefined}>
      <div className="pb-[24px]">
        {isLoading && <LoadingState />}

        {isError && (
          <>
            <p className="text-[14px] font-medium leading-relaxed text-ink">We could not open the payment just now. Your order is placed; you can pay from its chat at any time.</p>
            <button type="button" onClick={onDone} className="mt-[20px] h-[40px] w-full cursor-pointer rounded-[10px] border border-chip bg-white text-[14px] font-semibold text-ink hover:bg-surface">
              Continue
            </button>
          </>
        )}

        {offer && !offer.canPay && (
          <>
            <p className="text-[14px] font-medium leading-relaxed text-ink">{offer.reason}</p>
            <button type="button" onClick={onDone} className="mt-[20px] h-[40px] w-full cursor-pointer rounded-[10px] border border-chip bg-white text-[14px] font-semibold text-ink hover:bg-surface">
              Continue
            </button>
          </>
        )}

        {offer?.canPay && (
          <>
            <p className="text-[14px] font-medium leading-relaxed text-ink">{notice.advanceLead}</p>

            <ul className="mt-[14px] flex flex-col gap-[8px]">
              {notice.benefits.map((benefit) => (
                <li key={benefit} className="flex items-start gap-[8px] text-[13px] font-medium text-ink">
                  <HugeiconsIcon icon={CheckmarkCircle02Icon} size={18} className="mt-[1px] shrink-0 text-primary" />
                  <span className="leading-relaxed">{benefit}</span>
                </li>
              ))}
            </ul>

            <div className="mt-[18px] rounded-[12px] border border-line bg-surface p-[14px]">
              {offer.isPricePending ? (
                <p className="text-[13px] font-medium leading-relaxed text-muted">
                  The price of this order is set after our partner has seen the work. Paying {formatTaka(suggested)} now is taken off that bill.
                </p>
              ) : (
                <>
                  <div className="flex justify-between text-[13px] font-medium text-muted"><span>Your bill</span><span>{formatTaka(offer.totalPrice)}</span></div>
                  <div className="mt-[8px] flex justify-between border-t border-line pt-[8px] text-[15px] font-semibold text-ink"><span>Still to pay</span><span>{formatTaka(offer.dueAmount)}</span></div>
                </>
              )}
            </div>

            <p className="mt-[16px] text-[13px] font-semibold text-ink">How much will you pay now?</p>
            <OrderField icon={Wallet01Icon}>
              <input
                inputMode="numeric"
                value={draft === null ? String(suggested) : draft}
                onChange={(event) => setDraft(event.target.value.replace(/\D/g, '').replace(/^0+/, '').slice(0, 7))}
                aria-label="Advance amount"
                className={fieldControlClass}
              />
            </OrderField>
            {amount > max && (
              <p className="mt-[6px] text-[12px] font-medium text-[#d64545]">
                {offer.isPricePending ? `This order has no price yet, so ${formatTaka(max)} is the most you can pay now.` : `You cannot pay more than ${formatTaka(max)}.`}
              </p>
            )}

            {isAmountValid ? (
              <div className="mt-[16px]">
                <BkashManualPay purpose="ORDER_ADVANCE" orderId={orderId} amount={amount} submitLabel={`${notice.payLabel} ${formatTaka(amount)}`} onDone={onDone} />
              </div>
            ) : (
              <p className="mt-[12px] text-[12px] font-medium text-muted">Write how much you will pay, then you see where to send it on bKash.</p>
            )}

            <button type="button" onClick={onDone} className="mt-[16px] h-[40px] w-full cursor-pointer rounded-[10px] border border-chip bg-white text-[14px] font-semibold text-ink hover:bg-surface">
              {notice.skipLabel}
            </button>
          </>
        )}
      </div>
    </SidePanelShell>
  );
}
