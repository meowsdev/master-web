'use client';

import { useState } from 'react';
import { HugeiconsIcon } from '@hugeicons/react';
import { Link01Icon, LockIcon } from '@hugeicons/core-free-icons';
import { formatTaka } from '@/components/modals/place-order/format-taka';
import { useOrderDelivery } from '@/hooks/useOrderDelivery';
import { Order, OrderStatus } from '@/types/order.types';
import { BkashManualPay } from '../payment/BkashManualPay';
import { chatActionClass } from './chat-action';

const formatTime = (isoDate: string) =>
  new Date(isoDate).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }).replace(':', '.');

/*
 * The work can be handed over once the job is really running, and again after it closed (a corrected file).
 * One card at a time (owner, 2026-12-12): while the price is still being agreed, only the price card is there;
 * the delivery card follows when the price is settled and the work has started.
 */
export const isDeliverable = (order: Order) =>
  !order.isPricePending && (order.orderStatus === OrderStatus.IN_PROGRESS || order.orderStatus === OrderStatus.COMPLETED);

/*
 * The locked card's "Accept & Pay" (owner, 2026-12-12): the customer pays the whole due right here and the links
 * open. The money is a bKash send money as everywhere else (docs/manual-bkash-payment.md), so the office approves
 * it first; the card polls while it is locked and unlocks itself the moment the due is cleared.
 * The order waits for its completion payment -> that payment; otherwise the due is cleared as an advance.
 */
function PayToUnlock({ order, dueAmount }: { order: Order; dueAmount: number }) {
  const [isPaying, setIsPaying] = useState(false);
  const payment = order.paymentAndTip;
  const isAwaitingCompletion =
    order.orderStatus === OrderStatus.IN_PROGRESS && payment?.paymentMode === 'ONLINE' && payment?.confirmationStatus === 'PENDING';
  const due = dueAmount > 0 ? dueAmount : Number(order.dueAmount);
  if (!(due > 0)) return null;

  if (isPaying) {
    return (
      <div className="mt-[12px]">
        <BkashManualPay
          purpose={isAwaitingCompletion ? 'ORDER_COMPLETION' : 'ORDER_ADVANCE'}
          orderId={order.id}
          amount={due}
          submitLabel={`${formatTaka(due)} পাঠিয়েছি`}
        />
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={() => setIsPaying(true)}
      className="btn-solid-ink mt-[12px] w-full cursor-pointer rounded-[10px] bg-ink px-[18px] py-[10px] text-[15px] font-semibold text-white"
    >
      {`Accept & Pay- ${formatTaka(due)}`}
    </button>
  );
}

/** The form the provider / technician / staff sends a link with. */
function SendLinkForm({ onSend, isSending }: { onSend: (body: { link: string; note?: string }) => void; isSending: boolean }) {
  const [isOpen, setIsOpen] = useState(false);
  const [link, setLink] = useState('');
  const [note, setNote] = useState('');
  const isReady = /^https?:\/\/\S+$/i.test(link.trim());

  if (!isOpen) {
    return (
      <button type="button" onClick={() => setIsOpen(true)} className={`${chatActionClass} mt-[12px] w-full`}>
        কাজের লিঙ্ক পাঠান
      </button>
    );
  }

  return (
    <div className="mt-[12px]">
      <input
        value={link}
        onChange={(event) => setLink(event.target.value.slice(0, 500))}
        placeholder="https://drive.google.com/..."
        aria-label="কাজের লিঙ্ক"
        className="w-full rounded-[10px] border border-line p-[10px] text-[14px] font-medium text-ink outline-none placeholder:text-muted focus:border-primary"
      />
      <input
        value={note}
        onChange={(event) => setNote(event.target.value.slice(0, 500))}
        placeholder="কী দিলেন? (ঐচ্ছিক)"
        aria-label="ডেলিভারির নোট"
        className="mt-[8px] w-full rounded-[10px] border border-line p-[10px] text-[14px] font-medium text-ink outline-none placeholder:text-muted focus:border-primary"
      />
      <div className="mt-[10px] flex gap-[10px]">
        <button
          type="button"
          disabled={!isReady || isSending}
          onClick={() => {
            onSend({ link: link.trim(), ...(note.trim() ? { note: note.trim() } : {}) });
            setLink('');
            setNote('');
            setIsOpen(false);
          }}
          className={`${chatActionClass} flex-1`}
        >
          {isSending ? 'পাঠানো হচ্ছে...' : 'পাঠান'}
        </button>
        <button type="button" onClick={() => setIsOpen(false)} className="h-[40px] flex-1 cursor-pointer rounded-[10px] border border-line bg-white text-[14px] font-medium text-muted">
          বাতিল
        </button>
      </div>
      <p className="mt-[8px] text-[12px] font-medium leading-relaxed text-muted">
        পেমেন্ট সম্পন্ন না হলে কাস্টমার লিঙ্কটি দেখতে পাবেন, কিন্তু খুলতে পারবেন না।
      </p>
    </div>
  );
}

/**
 * A digital order's finished work (owner, 2026-12-12): the provider sends a drive / document link, and the customer
 * sees that it arrived at once but can open it only after the payment is complete. Everyone working on the order,
 * and staff, always see the link. Nothing is shown for a Home & Field order.
 */
export function OrderDeliveryCard({ order, userId }: { order: Order; userId: string }) {
  const { isDigital, items, isLocked, dueAmount, canAdd, add } = useOrderDelivery(order, userId);
  if (!isDigital) return null;
  const canSend = canAdd && isDeliverable(order);
  if (items.length === 0 && !canSend) return null;

  return (
    <article className="w-full max-w-[460px] rounded-[16px] bg-white p-[16px] text-ink shadow-sm">
      <h3 className="text-[14px] font-semibold">কাজের ডেলিভারি</h3>

      {items.length === 0 ? (
        <p className="mt-[8px] text-[13px] font-medium leading-relaxed text-muted">
          কাজ শেষ হলে ড্রাইভ বা ডকুমেন্টের লিঙ্ক এখান থেকে পাঠান।
        </p>
      ) : (
        <ul className="mt-[12px] flex flex-col gap-[12px]">
          {items.map((item) => (
            <li key={item.id} className="rounded-[12px] border border-line p-[12px]">
              {item.note && <p className="text-[13px] font-medium leading-relaxed text-ink [overflow-wrap:anywhere]">{item.note}</p>}
              {item.link ? (
                <a
                  href={item.link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-[8px] flex items-center gap-[8px] text-[14px] font-semibold text-primary [overflow-wrap:anywhere]"
                >
                  <HugeiconsIcon icon={Link01Icon} size={18} className="shrink-0" />
                  <span className="min-w-0">লিঙ্কটি খুলুন</span>
                </a>
              ) : (
                <p className="mt-[8px] flex items-center gap-[8px] text-[13px] font-medium text-muted">
                  <HugeiconsIcon icon={LockIcon} size={18} className="shrink-0" />
                  <span className="min-w-0">লিঙ্ক পাঠানো হয়েছে — পেমেন্ট সম্পন্ন হলে খুলবে</span>
                </p>
              )}
              <time className="mt-[8px] block text-[12px] font-medium text-muted">{formatTime(item.createdAt)}</time>
            </li>
          ))}
        </ul>
      )}

      {isLocked && items.length > 0 && (
        <>
          <p className="mt-[12px] rounded-[10px] bg-[#fff4e5] px-[12px] py-[8px] text-[12px] font-medium leading-relaxed text-[#b7791f]">
            বাকি {formatTaka(dueAmount)} পেমেন্ট সম্পন্ন করলে লিঙ্কটি খুলে যাবে এবং অর্ডারটি কমপ্লিট হয়ে যাবে।
          </p>
          {/* Only the customer is ever locked out, so this button is theirs alone. */}
          <PayToUnlock order={order} dueAmount={dueAmount} />
        </>
      )}

      {canSend && <SendLinkForm onSend={(body) => add.mutate(body)} isSending={add.isPending} />}
    </article>
  );
}
