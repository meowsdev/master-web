'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { HugeiconsIcon } from '@hugeicons/react';
import { CheckmarkCircle02Icon, Wallet01Icon } from '@hugeicons/core-free-icons';
import { SidePanelShell } from '@/components/modals/SidePanelShell';
import { OrderField, fieldControlClass } from '@/components/modals/place-order/OrderField';
import { formatTaka } from '@/components/modals/place-order/format-taka';
import { LoadingState } from '@/components/ui/BrandLoader';
import { PaymentMethods } from '@/components/super-app/payment/PaymentMethods';
import { OrderConfirmNotice, orderConfirmFlowService } from '@/services/order-confirm-flow.service';

/*
 * The reading order of a client panel, in one place (owner, 2026-12-18): a heading is read first, a lead sentence
 * carries the point, body text sits under it quieter, and every section is told apart by the gap above it. Never
 * give a heading and the lines under it the same size and weight: then nothing reads as the heading.
 */
const panelHeadingClass = 'text-[13px] font-semibold uppercase tracking-[0.5px] text-muted';
const panelLeadClass = 'text-[15px] font-semibold leading-snug tracking-[-0.2px] text-ink';
const panelBodyClass = 'text-[13px] font-normal leading-relaxed text-muted';
/** A section of its own: a clear gap above it, its own lines close together inside. */
const sectionGapClass = 'mt-[24px] flex flex-col gap-[10px]';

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
    // stayOpenForOthers: closing this panel counts as the client answering, so another panel opening must not do it.
    <SidePanelShell title={notice.advanceTitle} onClose={isDismissible ? onDone : undefined} stayOpenForOthers>
      <div className="pb-[24px]">
        {isLoading && <LoadingState />}

        {isError && (
          <>
            <p className="text-[14px] font-medium leading-relaxed text-ink">Payment could not open. You can pay from the order chat.</p>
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
            {/* Section 1: the offer. Its line leads, in the panel's heading weight; the benefits read under it, quieter. */}
            <section className="flex flex-col gap-[10px]">
              <p className={panelLeadClass}>{notice.advanceLead}</p>
              <ul className="flex flex-col gap-[8px]">
                {notice.benefits.map((benefit) => (
                  <li key={benefit} className={`flex items-start gap-[8px] ${panelBodyClass}`}>
                    {/* The quiet grey of the profile panel's own icons (railIconClass), not the brand green. */}
                    <HugeiconsIcon icon={CheckmarkCircle02Icon} size={18} strokeWidth={1.7} className="mt-[1px] shrink-0 text-muted" />
                    <span>{benefit}</span>
                  </li>
                ))}
              </ul>
            </section>

            {/* Section 2: what the order stands at. */}
            <section className={sectionGapClass}>
              <h4 className={panelHeadingClass}>Your bill</h4>
              <div className="rounded-[12px] border border-line bg-surface p-[14px]">
                {offer.isPricePending ? (
                  <p className={panelBodyClass}>No price yet. {formatTaka(suggested)} now comes off the bill.</p>
                ) : (
                  <>
                    <div className={`flex justify-between ${panelBodyClass}`}><span>Total</span><span>{formatTaka(offer.totalPrice)}</span></div>
                    <div className="mt-[8px] flex justify-between border-t border-line pt-[8px] text-[15px] font-semibold text-ink"><span>Still to pay</span><span>{formatTaka(offer.dueAmount)}</span></div>
                  </>
                )}
              </div>
            </section>

            {/* Section 3: the amount and how to send it. */}
            <section className={sectionGapClass}>
              <h4 className={panelHeadingClass}>How much now?</h4>
              <OrderField icon={Wallet01Icon}>
                <input
                  inputMode="numeric"
                  value={draft === null ? String(suggested) : draft}
                  onChange={(event) => setDraft(event.target.value.replace(/\D/g, '').replace(/^0+/, '').slice(0, 7))}
                  aria-label="Advance amount"
                  className={fieldControlClass}
                />
              </OrderField>
              {amount > max && <p className="text-[12px] font-medium text-[#d64545]">{formatTaka(max)} is the most you can pay now.</p>}
              {isAmountValid ? (
                <PaymentMethods purpose="ORDER_ADVANCE" orderId={orderId} amount={amount} submitLabel={`${notice.payLabel} ${formatTaka(amount)}`} onDone={onDone} />
              ) : (
                <p className={panelBodyClass}>Write an amount to see how to pay.</p>
              )}
            </section>

            <button type="button" onClick={onDone} className="mt-[16px] h-[40px] w-full cursor-pointer rounded-[10px] border border-chip bg-white text-[14px] font-semibold text-ink hover:bg-surface">
              {notice.skipLabel}
            </button>
          </>
        )}
      </div>
    </SidePanelShell>
  );
}
