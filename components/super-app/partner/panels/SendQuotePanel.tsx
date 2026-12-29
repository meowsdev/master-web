'use client';

import { useState } from 'react';
import { translate, useT} from '@/lib/i18n';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { SidePanelShell } from '@/components/modals/SidePanelShell';
import { orderErrorMessage } from '@/hooks/useOrderPlaceFields';
import { useOrderQuotes } from '@/hooks/useOrderQuotes';
import { catalogService } from '@/services/catalog.service';
import { Order } from '@/types/order.types';
import { isDigitalOrder } from '@/hooks/useOrderDelivery';
import { DEFAULT_DIGITAL_REVISIONS } from '@/lib/revision';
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
  const t = useT();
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
      toast.success(isQuotation ? t('The new quotation was sent to the client.') : t('The price was sent to the client.'));
      void queryClient.invalidateQueries({ queryKey: ['order-quotes', userId, order.id] });
      onClose();
    } catch (error) {
      toast.error(orderErrorMessage(error, translate('Could not send the price')));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <SidePanelShell title={isQuotation ? 'Quotation edit' : latest ? t('Adjust the price') : t('Set the price')} onClose={onClose}>
      <p className="text-[13px] font-medium text-muted">
        {isQuotation
          ? t('Talk to the client and raise or lower the price. The new quotation replaces the old one, and once the client accepts it, that is the order price. Sending it restarts the 72 hours.')
          : t('Look at the work and set the price line by line: parts, labour or other costs. Once the client accepts it, that is the order price.')}
      </p>
      {order.bookingDetail?.description && (
        <div className="mt-[12px] rounded-[12px] bg-surface p-[12px] text-[13px] text-ink">
          <p className="mb-[4px] font-semibold text-ink">{t(isQuotation ? 'Service details' : 'What the client reported')}</p>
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
        placeholder={t('A short note to the client (optional)')}
        className="mt-[16px] w-full resize-none rounded-[8px] border border-line p-[10px] text-[14px] outline-none focus:border-primary"
      />

      <div className="mt-[28px] flex justify-center">
        <button type="button" onClick={submit} disabled={isSubmitting} className="cursor-pointer rounded-[8px] bg-primary px-[20px] py-[8px] text-[14px] font-semibold text-white transition-colors hover:bg-primary/90 disabled:cursor-not-allowed disabled:bg-primary-disabled">
          {isSubmitting ? 'Sending...' : isQuotation ? 'Send the new quotation' : latest ? t('Send the new price') : t('Send to the client')}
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
  const t = useT();
  const queryClient = useQueryClient();
  const { quotes } = useOrderQuotes(order, userId);
  const latest = quotes.length > 0 ? quotes[quotes.length - 1] : null;
  const [work, setWork] = useState<string | null>(null);
  const [totalText, setTotalText] = useState<string | null>(null);
  const [deadline, setDeadline] = useState<string | null>(null);
  /*
   * The rounds the offer includes (owner, 2026-12-29), the way Fiverr's "Create an offer" names them: the client
   * accepts a price, a deadline and a number of revisions in one go. It starts from what the order already has.
   */
  const [revisions, setRevisions] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const workText = work ?? latest?.note ?? (order.bookingDetail?.description ?? '');
  const revisionsValue = revisions ?? String(order.revisionsAllowed ?? DEFAULT_DIGITAL_REVISIONS);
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
        ...(revisionsValue === '' ? {} : { freeRevisions: Number(revisionsValue) }),
      });
      toast.success(translate('The price was sent to the client.'));
      void queryClient.invalidateQueries({ queryKey: ['order-quotes', userId, order.id] });
      void queryClient.invalidateQueries({ queryKey: ['my-orders-drawer'] });
      void queryClient.invalidateQueries({ queryKey: ['partner-assigned-orders'] });
      onClose();
    } catch (error) {
      toast.error(orderErrorMessage(error, translate('Could not send the price')));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <SidePanelShell title={latest ? t('Adjust the price') : t('Set the price')} onClose={onClose}>
      <p className="text-[13px] font-medium leading-relaxed text-muted">
        {t('Write as points what you will deliver and give a total price. Once the client accepts it, that is the order price.')}
      </p>

      <p className="mt-[16px] text-[15px] font-semibold text-ink">{t('What will be done')}</p>
      <textarea
        value={workText}
        onChange={(event) => setWork(event.target.value.slice(0, 500))}
        rows={8}
        placeholder={t('For example:\n- login and registration pages\n- shopping cart and checkout\n- admin panel')}
        className="mt-[10px] w-full resize-y rounded-[8px] border border-line p-[10px] text-[14px] font-medium leading-relaxed text-ink outline-none placeholder:text-muted focus:border-primary"
      />
      <p className="mt-[6px] text-[12px] font-medium text-muted">{workText.trim().length}/500</p>

      <p className="mt-[16px] text-[15px] font-semibold text-ink">{t('Total price (৳)')}</p>
      <input
        inputMode="numeric"
        value={totalValue}
        onChange={(event) => setTotalText(event.target.value.replace(/\D/g, '').replace(/^0+(?=\d)/, '').slice(0, 7))}
        aria-label={t('Total price')}
        className="mt-[10px] w-full rounded-[8px] border border-line p-[10px] text-[14px] font-medium text-ink outline-none focus:border-primary"
      />

      <p className="mt-[16px] text-[15px] font-semibold text-ink">{t('Number of revisions')}</p>
      <input
        inputMode="numeric"
        value={revisionsValue}
        onChange={(event) => setRevisions(event.target.value.replace(/\D/g, '').slice(0, 2))}
        aria-label={t('Number of revisions')}
        className="mt-[10px] w-full rounded-[8px] border border-line p-[10px] text-[14px] font-medium text-ink outline-none focus:border-primary"
      />
      <p className="mt-[6px] text-[12px] font-medium leading-relaxed text-muted">
        {t('How many times the client may send the work back, free of charge.')}
      </p>

      <p className="mt-[16px] text-[15px] font-semibold text-ink">{t('Delivery deadline')}</p>
      <input
        type="date"
        value={deadlineValue}
        min={new Date().toLocaleDateString('en-CA')}
        onChange={(event) => setDeadline(event.target.value)}
        aria-label={t('Delivery deadline')}
        className="mt-[10px] w-full rounded-[8px] border border-line p-[10px] text-[14px] font-medium text-ink outline-none focus:border-primary"
      />
      <p className="mt-[6px] text-[12px] font-medium leading-relaxed text-muted">
        {t('Change the deadline if you need to; it goes on the order together with the price.')}
      </p>

      <div className="mt-[16px] flex justify-between rounded-[12px] border border-line bg-surface p-[14px] text-[15px] font-semibold text-ink">
        <span>{t('Total')}</span>
        <span>{formatTaka(total > 0 ? total : 0)}</span>
      </div>

      <div className="mt-[24px] flex justify-center">
        <button
          type="button"
          onClick={submit}
          disabled={!isReady || isSubmitting}
          className="cursor-pointer rounded-[8px] bg-primary px-[20px] py-[8px] text-[14px] font-semibold text-white transition-colors hover:bg-primary/90 disabled:cursor-not-allowed disabled:bg-primary-disabled"
        >
          {isSubmitting ? t('Sending...') : t('Send to the client')}
        </button>
      </div>
      {!isReady && (
        <p className="mt-[10px] text-center text-[12px] font-medium text-muted">
          {t('Still needed')}: {[workText.trim().length < 5 && t('work description'), !(total >= 1) && t('total price'), !deadlineValue && t('deadline')].filter(Boolean).join(', ')}
        </p>
      )}
    </SidePanelShell>
  );
}
