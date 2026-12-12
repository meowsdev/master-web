'use client';

import { toast } from 'sonner';
import { HugeiconsIcon } from '@hugeicons/react';
import { FileDownloadIcon } from '@hugeicons/core-free-icons';
import { formatTaka } from '@/components/modals/place-order/format-taka';
import { useOrderQuotes } from '@/hooks/useOrderQuotes';
import { mustArriveBeforePricing } from '@/lib/order-countdown';
import { useOrderPanelStore } from '@/store/useOrderPanelStore';
import { memoFromOrderQuote, openQuotationPdf } from '@/lib/quotation-pdf';
import { Order } from '@/types/order.types';
import { OrderQuote } from '@/types/catalog.types';
import { isQuotationOrder } from '../provider/panels/SendQuotePanel';
import { QUOTE_ITEM_TYPE_LABEL } from './QuoteItemsEditor';
import { chatActionClass } from './chat-action';
import { isDigitalOrder } from '@/hooks/useOrderDelivery';

const STATUS_LABEL: Record<OrderQuote['status'], string> = {
  PENDING: 'আপনার উত্তরের অপেক্ষায়',
  ACCEPTED: 'Accept করা হয়েছে',
  REJECTED: 'Reject করা হয়েছে',
  REPLACED: 'নতুন দাম দিয়ে বদলানো হয়েছে',
};

/** Same as the backend: a quotation not accepted this long after its latest price puts the order on hold. */
const QUOTATION_ACCEPT_HOURS = 72;

/** Same as the backend: a price sent to a customer who has not verified their number is accepted after this. */
const UNVERIFIED_AUTO_ACCEPT_MINUTES = 15;

/** When the price was sent, like a message's time, so the card reads in the chat's order. */
const formatSentAt = (iso: string) =>
  new Date(iso).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }).replace(':', '.');

const formatClock = (iso: string, addMinutes: number) =>
  new Date(new Date(iso).getTime() + addMinutes * 60 * 1000).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });

const formatDeadline = (iso: string) =>
  new Date(new Date(iso).getTime() + QUOTATION_ACCEPT_HOURS * 60 * 60 * 1000).toLocaleString('en-GB', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });

/*
 * A custom order's price, in the chat, item by item, with Accept / Reject for the customer.
 * - A customer's own custom order: what the provider wants after the visit. Before any price arrives it says the
 *   visit is free and the price will come here.
 * - A quotation order (the + button's Quotation): the quotation itself, with what each line is for, how many and
 *   at what price, lines that may not be needed, the 72-hour deadline, and Download PDF (a memo with the brand's
 *   full logo and details and both signatures). The provider or an admin edits it from the order's actions.
 */
export function QuoteCard({ order, userId, viewer }: { order: Order; userId: string; viewer: 'CUSTOMER' | 'PROVIDER' | 'ADMIN' }) {
  const { quotes, accept, reject, isAnswering } = useOrderQuotes(order, userId);
  const isQuotation = isQuotationOrder(order);
  // Digital work has no parts or line prices: the price is written out with a total and a deadline.
  const isDigital = isDigitalOrder(order);
  if (!order.isPricePending && quotes.length === 0) return null;
  // The customer answers once a provider has taken the order (the chat opens then; questions come first).
  const isTaken = order.orderStatus === 'ACCEPTED' || order.orderStatus === 'IN_PROGRESS';
  /*
   * The price is the provider's own step, so it is a section of its own in the chat, like "পৌঁছেছি, কাজ শুরু"
   * (owner, 2026-12-10): "দাম ঠিক করুন" when the job has no price yet, "দাম অ্যাডজাস্ট করুন" on a price the
   * customer has not answered. Both open the same line-by-line editor on the right. On a timed order it waits for
   * the arrival, exactly as the backend does.
   */
  const isWorker = viewer === 'PROVIDER';
  const mustArriveFirst = mustArriveBeforePricing(order);
  const openPriceEditor = () => useOrderPanelStore.getState().open(order.id, 'quote');
  const arriveFirstNote = <p className="mt-[6px] text-center text-[12px] text-muted">আগে “পৌঁছেছি, কাজ শুরু” চাপুন, তারপর দাম ঠিক করা যাবে।</p>;
  const priceButtonClass = `mt-[12px] w-full ${chatActionClass}`;

  const downloadPdf = (quote: OrderQuote, version: number) => {
    if (!openQuotationPdf(memoFromOrderQuote(order, quote, version))) toast.error('Pop-up blocked. Allow pop-ups for this site to download the PDF.');
  };

  return (
    <div className="flex flex-col gap-[10px]">
      {!isQuotation && order.isPricePending && quotes.every((quote) => quote.status !== 'PENDING') && viewer === 'CUSTOMER' && (
        <div className="self-center rounded-[12px] border border-amber-200 bg-amber-50 px-[14px] py-[10px] text-center text-[13px] text-amber-800">
          Custom অর্ডার: প্রোভাইডার ভিজিট করে এখানে দাম পাঠাবে। ভিজিট ফ্রি।
        </div>
      )}

      {/* No price on the job yet: the provider sets it here, once they have arrived and seen the work (owner,
          2026-12-10: before the arrival there is nothing to price, so the card is not there at all). */}
      {isWorker && order.isPricePending && isTaken && !mustArriveFirst && quotes.every((quote) => quote.status !== 'PENDING') && (
        <div className="w-full max-w-[420px] self-center rounded-[16px] border border-line bg-white p-[14px]">
          <p className="text-[15px] font-semibold text-ink">দাম</p>
          <p className="mt-[4px] text-[13px] text-muted">
            {isDigital
              ? 'কী কী কাজ করে দেবেন লিখে মোট দাম আর ডেলিভারি ডেডলাইন পাঠান। কাস্টমার Accept করলে কাজ শুরু করুন।'
              : 'কাজটা দেখে প্রতিটি লাইন ধরে দাম ঠিক করুন: পার্টস, মজুরি বা অন্য খরচ। কাস্টমার Accept করলে কাজ শুরু করুন।'}
          </p>
          <button type="button" onClick={openPriceEditor} className={priceButtonClass}>
            দাম ঠিক করুন
          </button>
        </div>
      )}
      {quotes.map((quote, index) => {
        const isOpen = quote.status === 'PENDING';
        const optionalTotal = quote.items.filter((item) => item.isOptional).reduce((sum, item) => sum + Number(item.amount), 0);
        return (
          <div key={quote.id} className={`w-full max-w-[420px] self-center rounded-[16px] border bg-white p-[14px] ${isOpen ? 'border-primary' : 'border-line opacity-80'}`}>
            <div className="mb-[8px] flex items-center justify-between gap-[8px]">
              <p className="text-[15px] font-semibold text-ink">{isQuotation ? `Quotation${index > 0 ? ` (v${index + 1})` : ''}` : 'প্রোভাইডারের দাম'}</p>
              <span className={`rounded-full px-[8px] py-[2px] text-[11px] font-semibold ${isOpen ? 'bg-amber-100 text-amber-800' : quote.status === 'ACCEPTED' ? 'bg-secondary text-primary' : 'bg-surface text-muted'}`}>
                {viewer !== 'CUSTOMER' && isOpen ? 'কাস্টমারের উত্তরের অপেক্ষায়' : STATUS_LABEL[quote.status]}
              </span>
            </div>
            {quote.items.map((item, itemIndex) => (
              <div key={`${itemIndex}-${item.label}`} className={`flex justify-between gap-[10px] py-[2px] text-[13px] ${item.isOptional ? 'text-muted' : 'text-ink'}`}>
                <span className="flex min-w-0 flex-col">
                  <span>
                    {item.label}
                    {item.quantity !== undefined && ` × ${item.quantity}`}
                    {item.type && <span className="ml-[6px] text-[11px] text-muted">{QUOTE_ITEM_TYPE_LABEL[item.type]}</span>}
                    {item.isOptional && <span className="ml-[6px] text-[11px] font-semibold text-[#b7791f]">প্রয়োজন হলে</span>}
                  </span>
                  {item.purpose && <span className="text-[12px] text-muted">{item.purpose}</span>}
                </span>
                <span className="shrink-0">{formatTaka(item.amount)}</span>
              </div>
            ))}
            <div className="mt-[8px] flex justify-between border-t border-line pt-[8px] text-[15px] font-semibold text-ink">
              <span>Total</span>
              <span>{formatTaka(quote.totalAmount)}</span>
            </div>
            {optionalTotal > 0 && <p className="text-right text-[12px] text-muted">প্রয়োজন হলে আরও {formatTaka(optionalTotal)}</p>}
            {quote.note && <p className="mt-[8px] whitespace-pre-line text-[13px] text-muted">“{quote.note}”</p>}
            <time className="mt-[8px] block text-[12px] font-medium text-muted">{formatSentAt(quote.createdAt)}</time>
            {isQuotation && isOpen && !isTaken && (
              <p className="mt-[8px] text-[12px] font-medium text-[#b7791f]">
                {viewer === 'CUSTOMER'
                  ? 'একজন প্রোভাইডার অর্ডারটি নেওয়ার পর চ্যাট চালু হবে। তখন প্রশ্ন করতে ও Accept করতে পারবেন।'
                  : 'প্রোভাইডার অর্ডারটি নিলে চ্যাট চালু হবে; কাস্টমারের সাথে কথা বলে তারপর দাম বদলানো যাবে।'}
              </p>
            )}
            {/* The customer has not verified their number (OTP), so they cannot answer: it is accepted by itself. */}
            {isOpen && isTaken && order.canPayOnline === false && (
              <p className="mt-[8px] text-[12px] font-medium text-[#b7791f]">
                কাস্টমার ভেরিফাইড নন: {formatClock(quote.createdAt, UNVERIFIED_AUTO_ACCEPT_MINUTES)}-এ দামটি নিজে থেকে Accept হবে।
              </p>
            )}
            {isQuotation && isOpen && isTaken && order.canPayOnline !== false && (
              <p className="mt-[8px] text-[12px] font-medium text-[#b7791f]">
                {formatDeadline(order.acceptedAt && order.acceptedAt > quote.createdAt ? order.acceptedAt : quote.createdAt)}-এর মধ্যে Accept না হলে অর্ডার Hold হবে।
                {viewer === 'CUSTOMER' ? ' প্রশ্ন থাকলে নিচে মেসেজ করুন।' : ''}
              </p>
            )}
            {viewer === 'CUSTOMER' && isOpen && isTaken && (
              <div className="mt-[12px] flex gap-[8px]">
                <button type="button" disabled={isAnswering} onClick={() => reject.mutate(quote.id)} className="flex-1 cursor-pointer rounded-[8px] border border-[#d64545] py-[8px] text-[14px] font-semibold text-[#d64545] hover:bg-[#fdecec] disabled:opacity-50">
                  Reject
                </button>
                <button type="button" disabled={isAnswering} onClick={() => accept.mutate(quote.id)} className="flex-1 cursor-pointer rounded-[8px] bg-primary py-[8px] text-[14px] font-semibold text-white hover:bg-primary/90 disabled:bg-primary-disabled">
                  Accept
                </button>
              </div>
            )}
            {viewer === 'CUSTOMER' && isOpen && isTaken && <p className="mt-[6px] text-center text-[11px] text-muted">Reject করলে অর্ডার বাতিল হবে, কোনো চার্জ নেই।</p>}
            {/* A price the customer has not answered yet: the provider can still change it, line by line. */}
            {isWorker && isOpen && isTaken && (
              <>
                <button type="button" disabled={mustArriveFirst} onClick={openPriceEditor} className={priceButtonClass}>
                  দাম অ্যাডজাস্ট করুন
                </button>
                {mustArriveFirst && arriveFirstNote}
              </>
            )}
            {isQuotation && quote.status !== 'REPLACED' && (
              <button
                type="button"
                onClick={() => downloadPdf(quote, index + 1)}
                className="mt-[10px] flex h-[36px] w-full cursor-pointer items-center justify-center gap-[6px] rounded-[10px] border border-chip bg-white text-[13px] font-semibold text-ink hover:bg-surface"
              >
                <HugeiconsIcon icon={FileDownloadIcon} size={16} strokeWidth={1.8} />
                Download PDF
              </button>
            )}
          </div>
        );
      })}
    </div>
  );
}
