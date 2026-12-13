'use client';

import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { SidePanelShell } from '@/components/modals/SidePanelShell';
import { orderErrorMessage } from '@/hooks/useOrderPlaceFields';
import { useOrderQuotes } from '@/hooks/useOrderQuotes';
import { catalogService } from '@/services/catalog.service';
import { Order } from '@/types/order.types';
import { isDigitalOrder } from '@/hooks/useOrderDelivery';
import { formatTaka } from '@/components/modals/place-order/format-taka';
import { EMPTY_QUOTE_ROW, QuoteItemRow, QuoteItemsEditor, quoteRowsProblem, toQuoteItems, toQuoteRows } from '../../order-chat/QuoteItemsEditor';

/** A quotation order (the + button's Quotation, by a partner or an admin), not a client's own custom order. */
export const isQuotationOrder = (order: Pick<Order, 'createdByRole'>) => Boolean(order.createdByRole) && order.createdByRole !== 'CLIENT';

/*
 * The price of a custom order. Nothing is charged here: the client accepts it (it becomes the order's price) or
 * rejects it (the order is cancelled). A new price replaces an unanswered one.
 * - A client's own custom order: the partner's price after the site visit, as simple lines.
 * - A quotation order: editing its quotation (raise or lower the price), line by line, starting from the latest one.
 *   The partner or an admin can do it; the 72 hours start again and a 72-hour hold is lifted.
 */
export function SendQuotePanel({ order, userId, onClose }: { order: Order; userId: string; onClose: () => void }) {
  // Digital work has no parts or labour lines: it is written out, with one total and a deadline (owner, 2026-12-12).
  if (isDigitalOrder(order)) return <DigitalPricePanel order={order} userId={userId} onClose={onClose} />;
  return <LinePricePanel order={order} userId={userId} onClose={onClose} />;
}

function LinePricePanel({ order, userId, onClose }: { order: Order; userId: string; onClose: () => void }) {
  const isQuotation = isQuotationOrder(order);
  const queryClient = useQueryClient();
  const { quotes } = useOrderQuotes(order, userId);
  const latest = quotes.length > 0 ? quotes[quotes.length - 1] : null;
  const [quoteRows, setQuoteRows] = useState<QuoteItemRow[] | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Both start from the latest price when there is one (it is then an edit); the first price starts empty.
  const editedRows = quoteRows ?? (latest ? toQuoteRows(latest.items) : [EMPTY_QUOTE_ROW]);
  const noteText = note ?? (latest?.note ?? '');

  const submit = async () => {
    // One price editor for both (owner, 2026-12-10): a custom order's price is set line by line, like a quotation.
    const problem = quoteRowsProblem(editedRows);
    if (problem) {
      toast.error(problem);
      return;
    }
    const items = toQuoteItems(editedRows);
    setIsSubmitting(true);
    try {
      await catalogService.sendQuote(order.id, { items, note: noteText.trim() || undefined });
<<<<<<< Updated upstream
      toast.success(isQuotation ? 'নতুন Quotation ক্লায়েন্টের কাছে পাঠানো হয়েছে।' : 'দাম ক্লায়েন্টের কাছে পাঠানো হয়েছে।');
=======
      toast.success(isQuotation ? 'The new quotation was sent to the client.' : 'The price was sent to the client.');
>>>>>>> Stashed changes
      void queryClient.invalidateQueries({ queryKey: ['order-quotes', userId, order.id] });
      onClose();
    } catch (error) {
      toast.error(orderErrorMessage(error, 'Could not send the price'));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <SidePanelShell title={isQuotation ? 'Quotation edit' : latest ? 'Adjust the price' : 'Set the price'} onClose={onClose}>
      <p className="text-[13px] font-medium text-muted">
        {isQuotation
<<<<<<< Updated upstream
          ? 'ক্লায়েন্টের সাথে কথা বলে দাম বাড়ান বা কমান। নতুন Quotation আগেরটার জায়গা নেবে, ক্লায়েন্ট Accept করলে এটাই অর্ডারের দাম হবে। পাঠালে ৭২ ঘণ্টা আবার শুরু হবে।'
          : 'কাজটা দেখে প্রতিটি লাইন ধরে দাম ঠিক করুন: পার্টস, মজুরি বা অন্য খরচ। ক্লায়েন্ট Accept করলে এটাই অর্ডারের দাম হবে।'}
      </p>
      {order.bookingDetail?.description && (
        <div className="mt-[12px] rounded-[12px] bg-surface p-[12px] text-[13px] text-ink">
          <p className="mb-[4px] font-semibold text-ink">{isQuotation ? 'সার্ভিসের বিস্তারিত' : 'ক্লায়েন্টের সমস্যা'}</p>
=======
          ? 'Talk to the client and raise or lower the price. The new quotation replaces the old one, and once the client accepts it, that is the order price. Sending it restarts the 72 hours.'
          : 'Look at the work and set the price line by line: parts, labour or other costs. Once the client accepts it, that is the order price.'}
      </p>
      {order.bookingDetail?.description && (
        <div className="mt-[12px] rounded-[12px] bg-surface p-[12px] text-[13px] text-ink">
          <p className="mb-[4px] font-semibold text-ink">{isQuotation ? 'Service details' : 'What the client reported'}</p>
>>>>>>> Stashed changes
          {order.bookingDetail.description}
        </div>
      )}

      <div className="mt-[16px]">
        <QuoteItemsEditor rows={editedRows} onChange={setQuoteRows} />
      </div>

      <textarea
        value={noteText}
        onChange={(event) => setNote(event.target.value)}
        maxLength={500}
        rows={2}
<<<<<<< Updated upstream
        placeholder="ক্লায়েন্টকে ছোট নোট (ঐচ্ছিক)"
=======
        placeholder="A short note to the client (optional)"
>>>>>>> Stashed changes
        className="mt-[16px] w-full resize-none rounded-[8px] border border-line p-[10px] text-[14px] outline-none focus:border-primary"
      />

      <div className="mt-[28px] flex justify-center">
        <button type="button" onClick={submit} disabled={isSubmitting} className="cursor-pointer rounded-[8px] bg-primary px-[20px] py-[8px] text-[14px] font-semibold text-white transition-colors hover:bg-primary/90 disabled:cursor-not-allowed disabled:bg-primary-disabled">
<<<<<<< Updated upstream
          {isSubmitting ? 'পাঠানো হচ্ছে...' : isQuotation ? 'নতুন Quotation পাঠান' : latest ? 'নতুন দাম পাঠান' : 'ক্লায়েন্টের কাছে পাঠান'}
=======
          {isSubmitting ? 'Sending...' : isQuotation ? 'Send the new quotation' : latest ? 'Send the new price' : 'Send to the client'}
>>>>>>> Stashed changes
        </button>
      </div>
    </SidePanelShell>
  );
}

/** The order's current delivery deadline (YYYY-MM-DD), so the field opens with it. */
const currentDeadline = (order: Order) => (order.bookingDetail?.scheduledDate ?? '').slice(0, 10);

/*
 * A digital order's price (owner, 2026-12-12): the work written out point by point, one total, and the delivery
 * deadline the partner can move while they are at it. No parts, no labour lines — there is nothing to buy.
 * It is sent as the same quote as any other price (one line), so Accept, payment and the chat card are unchanged.
 */
function DigitalPricePanel({ order, userId, onClose }: { order: Order; userId: string; onClose: () => void }) {
  const queryClient = useQueryClient();
  const { quotes } = useOrderQuotes(order, userId);
  const latest = quotes.length > 0 ? quotes[quotes.length - 1] : null;
  const [work, setWork] = useState<string | null>(null);
  const [totalText, setTotalText] = useState<string | null>(null);
  const [deadline, setDeadline] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const workText = work ?? latest?.note ?? (order.bookingDetail?.description ?? '');
  const totalValue = totalText ?? (latest ? String(Math.round(Number(latest.totalAmount))) : '');
  const deadlineValue = deadline ?? currentDeadline(order);
  const total = Number(totalValue);
  const isReady = workText.trim().length >= 5 && totalValue !== '' && total >= 1 && Boolean(deadlineValue);

  const submit = async () => {
    if (!isReady) return;
    setIsSubmitting(true);
    try {
      await catalogService.sendQuote(order.id, {
        items: [{ label: 'Digital work', amount: total }],
        note: workText.trim().slice(0, 500),
        ...(deadlineValue && deadlineValue !== currentDeadline(order) ? { deadline: deadlineValue } : {}),
      });
<<<<<<< Updated upstream
      toast.success('দাম ক্লায়েন্টের কাছে পাঠানো হয়েছে।');
=======
      toast.success('The price was sent to the client.');
>>>>>>> Stashed changes
      void queryClient.invalidateQueries({ queryKey: ['order-quotes', userId, order.id] });
      void queryClient.invalidateQueries({ queryKey: ['my-orders-drawer'] });
      void queryClient.invalidateQueries({ queryKey: ['partner-assigned-orders'] });
      onClose();
    } catch (error) {
      toast.error(orderErrorMessage(error, 'Could not send the price'));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <SidePanelShell title={latest ? 'Adjust the price' : 'Set the price'} onClose={onClose}>
      <p className="text-[13px] font-medium leading-relaxed text-muted">
<<<<<<< Updated upstream
        কী কী কাজ করে দেবেন, পয়েন্ট আকারে লিখুন আর মোট দাম দিন। ক্লায়েন্ট Accept করলে এটাই অর্ডারের দাম হবে।
=======
        Write as points what you will deliver and give a total price. Once the client accepts it, that is the order price.
>>>>>>> Stashed changes
      </p>

      <p className="mt-[16px] text-[15px] font-semibold text-ink">What will be done</p>
      <textarea
        value={workText}
        onChange={(event) => setWork(event.target.value.slice(0, 500))}
        rows={8}
        placeholder={'For example:\n- login and registration pages\n- shopping cart and checkout\n- admin panel'}
        className="mt-[10px] w-full resize-y rounded-[8px] border border-line p-[10px] text-[14px] font-medium leading-relaxed text-ink outline-none placeholder:text-muted focus:border-primary"
      />
      <p className="mt-[6px] text-[12px] font-medium text-muted">{workText.trim().length}/500</p>

      <p className="mt-[16px] text-[15px] font-semibold text-ink">Total price (৳)</p>
      <input
        inputMode="numeric"
        value={totalValue}
        onChange={(event) => setTotalText(event.target.value.replace(/\D/g, '').replace(/^0+(?=\d)/, '').slice(0, 7))}
        aria-label="Total price"
        className="mt-[10px] w-full rounded-[8px] border border-line p-[10px] text-[14px] font-medium text-ink outline-none focus:border-primary"
      />

      <p className="mt-[16px] text-[15px] font-semibold text-ink">Delivery deadline</p>
      <input
        type="date"
        value={deadlineValue}
        min={new Date().toLocaleDateString('en-CA')}
        onChange={(event) => setDeadline(event.target.value)}
        aria-label="Delivery deadline"
        className="mt-[10px] w-full rounded-[8px] border border-line p-[10px] text-[14px] font-medium text-ink outline-none focus:border-primary"
      />
      <p className="mt-[6px] text-[12px] font-medium leading-relaxed text-muted">
        Change the deadline if you need to; it goes on the order together with the price.
      </p>

      <div className="mt-[16px] flex justify-between rounded-[12px] border border-line bg-surface p-[14px] text-[15px] font-semibold text-ink">
        <span>Total</span>
        <span>{formatTaka(total > 0 ? total : 0)}</span>
      </div>

      <div className="mt-[24px] flex justify-center">
        <button
          type="button"
          onClick={submit}
          disabled={!isReady || isSubmitting}
          className="cursor-pointer rounded-[8px] bg-primary px-[20px] py-[8px] text-[14px] font-semibold text-white transition-colors hover:bg-primary/90 disabled:cursor-not-allowed disabled:bg-primary-disabled"
        >
<<<<<<< Updated upstream
          {isSubmitting ? 'পাঠানো হচ্ছে...' : 'ক্লায়েন্টের কাছে পাঠান'}
=======
          {isSubmitting ? 'Sending...' : 'Send to the client'}
>>>>>>> Stashed changes
        </button>
      </div>
      {!isReady && (
        <p className="mt-[10px] text-center text-[12px] font-medium text-muted">
          Still needed: {[workText.trim().length < 5 && 'work description', !(total >= 1) && 'total price', !deadlineValue && 'deadline'].filter(Boolean).join(', ')}
        </p>
      )}
    </SidePanelShell>
  );
}
