'use client';

import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { SidePanelShell } from '@/components/modals/SidePanelShell';
import { orderErrorMessage } from '@/hooks/useOrderPlaceFields';
import { useOrderQuotes } from '@/hooks/useOrderQuotes';
import { catalogService } from '@/services/catalog.service';
import { Order } from '@/types/order.types';
import { EMPTY_QUOTE_ROW, QuoteItemRow, QuoteItemsEditor, quoteRowsProblem, toQuoteItems, toQuoteRows } from '../../order-chat/QuoteItemsEditor';

/** A quotation order (the + button's Quotation, by a provider or an admin), not a customer's own custom order. */
export const isQuotationOrder = (order: Pick<Order, 'createdByRole'>) => Boolean(order.createdByRole) && order.createdByRole !== 'CUSTOMER';

/*
 * The price of a custom order. Nothing is charged here: the customer accepts it (it becomes the order's price) or
 * rejects it (the order is cancelled). A new price replaces an unanswered one.
 * - A customer's own custom order: the provider's price after the site visit, as simple lines.
 * - A quotation order: editing its quotation (raise or lower the price), line by line, starting from the latest one.
 *   The provider or an admin can do it; the 72 hours start again and a 72-hour hold is lifted.
 */
export function SendQuotePanel({ order, userId, onClose }: { order: Order; userId: string; onClose: () => void }) {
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
      toast.success(isQuotation ? 'নতুন Quotation কাস্টমারের কাছে পাঠানো হয়েছে।' : 'দাম কাস্টমারের কাছে পাঠানো হয়েছে।');
      void queryClient.invalidateQueries({ queryKey: ['order-quotes', userId, order.id] });
      onClose();
    } catch (error) {
      toast.error(orderErrorMessage(error, 'Could not send the price'));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <SidePanelShell title={isQuotation ? 'Quotation edit' : latest ? 'দাম অ্যাডজাস্ট করুন' : 'দাম ঠিক করুন'} onClose={onClose}>
      <p className="text-[13px] font-medium text-muted">
        {isQuotation
          ? 'কাস্টমারের সাথে কথা বলে দাম বাড়ান বা কমান। নতুন Quotation আগেরটার জায়গা নেবে, কাস্টমার Accept করলে এটাই অর্ডারের দাম হবে। পাঠালে ৭২ ঘণ্টা আবার শুরু হবে।'
          : 'কাজটা দেখে প্রতিটি লাইন ধরে দাম ঠিক করুন: পার্টস, মজুরি বা অন্য খরচ। কাস্টমার Accept করলে এটাই অর্ডারের দাম হবে।'}
      </p>
      {order.bookingDetail?.description && (
        <div className="mt-[12px] rounded-[12px] bg-surface p-[12px] text-[13px] text-ink">
          <p className="mb-[4px] font-semibold text-ink">{isQuotation ? 'সার্ভিসের বিস্তারিত' : 'কাস্টমারের সমস্যা'}</p>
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
        placeholder="কাস্টমারকে ছোট নোট (ঐচ্ছিক)"
        className="mt-[16px] w-full resize-none rounded-[8px] border border-line p-[10px] text-[14px] outline-none focus:border-primary"
      />

      <div className="mt-[28px] flex justify-center">
        <button type="button" onClick={submit} disabled={isSubmitting} className="cursor-pointer rounded-[8px] bg-primary px-[20px] py-[8px] text-[14px] font-semibold text-white transition-colors hover:bg-primary/90 disabled:cursor-not-allowed disabled:bg-primary-disabled">
          {isSubmitting ? 'পাঠানো হচ্ছে...' : isQuotation ? 'নতুন Quotation পাঠান' : latest ? 'নতুন দাম পাঠান' : 'কাস্টমারের কাছে পাঠান'}
        </button>
      </div>
    </SidePanelShell>
  );
}
