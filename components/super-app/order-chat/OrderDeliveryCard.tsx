'use client';

import { useState } from 'react';
import { HugeiconsIcon } from '@hugeicons/react';
import { Link01Icon, LockIcon } from '@hugeicons/core-free-icons';
import { formatTaka } from '@/components/modals/place-order/format-taka';
import { useOrderDelivery } from '@/hooks/useOrderDelivery';
import { Order, OrderStatus } from '@/types/order.types';
import { chatActionClass, chatActionPlainClass } from './chat-action';
import { canAskRevisionBeforeAccepting, freeRevisionsLeft } from '@/lib/revision';
import { useOrderPanelStore } from '@/store/useOrderPanelStore';
import { useT } from '@/lib/i18n';

const formatTime = (isoDate: string) =>
  new Date(isoDate).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }).replace(':', '.');

/** "15 December, 4.00 pm": when silence starts counting as "the work is good". */
const formatMoment = (isoDate: string) =>
  new Date(isoDate).toLocaleString('en-GB', { day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit' });

/*
 * The work can be handed over once the job is really running, and again after it closed (a corrected file).
 * One card at a time (owner, 2026-12-12): while the price is still being agreed, only the price card is there;
 * the delivery card follows when the price is settled and the work has started.
 */
export const isDeliverable = (order: Order) =>
  !order.isPricePending && (order.orderStatus === OrderStatus.IN_PROGRESS || order.orderStatus === OrderStatus.COMPLETED);

/** The form the partner / specialist / staff sends a link with. */
function SendLinkForm({ onSend, isSending }: { onSend: (body: { link: string; note?: string }) => void; isSending: boolean }) {
  const t = useT();
  const [isOpen, setIsOpen] = useState(false);
  const [link, setLink] = useState('');
  const [note, setNote] = useState('');
  const isReady = /^https?:\/\/\S+$/i.test(link.trim());

  if (!isOpen) {
    return (
      <button type="button" onClick={() => setIsOpen(true)} className={`${chatActionClass} mt-[12px] w-full`}>
        {t('Send the work link')}
      </button>
    );
  }

  return (
    <div className="mt-[12px]">
      <input
        value={link}
        onChange={(event) => setLink(event.target.value.slice(0, 500))}
        placeholder={t('https://drive.google.com/...')}
        aria-label={t('Work link')}
        className="w-full rounded-[10px] border border-line p-[10px] text-[14px] font-medium text-ink outline-none placeholder:text-muted focus:border-primary"
      />
      {/* What was done, in the partner's own words: the client reads it whether the link is open or not. */}
      <textarea
        value={note}
        onChange={(event) => setNote(event.target.value.slice(0, 500))}
        rows={4}
        placeholder={t('What you did, as bullet points\n- Login page\n- Admin panel')}
        aria-label={t('What the work was')}
        className="mt-[8px] w-full resize-y rounded-[10px] border border-line p-[10px] text-[14px] font-medium leading-relaxed text-ink outline-none placeholder:text-muted focus:border-primary"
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
          {isSending ? t('Sending...') : t('Send')}
        </button>
        <button type="button" onClick={() => setIsOpen(false)} className="h-[40px] flex-1 cursor-pointer rounded-[10px] border border-line bg-white text-[14px] font-medium text-muted">
          {t('Cancel')}
        </button>
      </div>
      <p className="mt-[8px] text-[12px] font-medium leading-relaxed text-muted">
        {t('Until the payment is complete the client can see the link but cannot open it.')}
      </p>
    </div>
  );
}

/**
 * A digital order's finished work (owner, 2026-12-12): the partner sends a drive / document link, and the client
 * sees that it arrived at once but can open it only after the payment is complete. Everyone working on the order,
 * and staff, always see the link. Nothing is shown for a Home & Field order.
 */
export function OrderDeliveryCard({ order, userId }: { order: Order; userId: string }) {
  const t = useT();
  const { isDigital, items, isLocked, dueAmount, canAdd, isAwaitingAcceptance, canAccept, autoAcceptAt, add, accept } =
    useOrderDelivery(order, userId);
  const openPanel = useOrderPanelStore((state) => state.open);
  if (!isDigital) return null;
  const canSend = canAdd && isDeliverable(order);
  const left = freeRevisionsLeft(order);
  // The client may send the work back instead of accepting it, while free rounds are left.
  const canAskRevision = (canAccept || isLocked) && canAskRevisionBeforeAccepting(order, items.length > 0);
  if (items.length === 0 && !canSend) return null;

  return (
    <article className="w-full max-w-[460px] rounded-[16px] bg-white p-[16px] text-ink shadow-sm">
      <h3 className="text-[14px] font-semibold">{t('Work delivery')}</h3>
      {/*
       * The rounds this order was sold with (owner, 2026-12-29). It sits on the delivery card because that is
       * where both sides are looking when the question comes up: the client before sending it back, the partner
       * before redoing it.
       */}
      {left !== null && (
        <p className="mt-[4px] text-[13px] font-normal text-muted">
          {`${t('Free revisions left')}: ${left.toLocaleString('en-GB')} / ${(order.revisionsAllowed ?? left).toLocaleString('en-GB')}`}
        </p>
      )}

      {items.length === 0 ? (
        <p className="mt-[8px] text-[13px] font-medium leading-relaxed text-muted">
          {t('Once the work is done, send the Drive or document link from here.')}
        </p>
      ) : (
        <ul className="mt-[12px] flex flex-col gap-[12px]">
          {items.map((item) => (
            <li key={item.id} className="rounded-[12px] border border-line p-[12px]">
              {/* The partner's own description of the work: always readable, payment or no payment. */}
              {item.note && (
                <p className="whitespace-pre-line text-[13px] font-medium leading-relaxed text-ink [overflow-wrap:anywhere]">{item.note}</p>
              )}
              {item.link ? (
                <a
                  href={item.link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-[8px] flex items-center gap-[8px] text-[14px] font-semibold text-primary [overflow-wrap:anywhere]"
                >
                  <HugeiconsIcon icon={Link01Icon} size={18} className="shrink-0" />
                  <span className="min-w-0">{t('Open the link')}</span>
                </a>
              ) : (
                <p className="mt-[8px] flex items-center gap-[8px] text-[13px] font-medium text-muted">
                  <HugeiconsIcon icon={LockIcon} size={18} className="shrink-0" />
                  <span className="min-w-0">{t('The link was sent — it opens once the payment is complete')}</span>
                </p>
              )}
              <time className="mt-[8px] block text-[12px] font-medium text-muted">{formatTime(item.createdAt)}</time>
            </li>
          ))}
        </ul>
      )}

      {isLocked && items.length > 0 && (
        <p className="mt-[12px] rounded-[10px] bg-warning-soft px-[12px] py-[8px] text-[12px] font-medium leading-relaxed text-warning">
          {t('Pay the remaining')} {formatTaka(dueAmount)} {t('and the link opens and the order completes.')}
        </p>
      )}

      {/*
       * The client's word closes a digital order (owner, 2026-12-29). The work is theirs to look at first --
       * the link is open, the bill is settled -- so nothing completes until they say it is good, or until the
       * three days run out. Sending it back for a revision is the other answer, right beside it.
       */}
      {canAccept && (
        <div className="mt-[12px] flex flex-col gap-[8px]">
          <div className="flex gap-[8px]">
            <button type="button" disabled={accept.isPending} onClick={() => accept.mutate()} className={`flex-1 ${chatActionClass}`}>
              {accept.isPending ? t('One moment...') : t('I have the work')}
            </button>
            {canAskRevision && (
              <button type="button" onClick={() => openPanel(order.id, 'revision')} className={`flex-1 ${chatActionPlainClass}`}>
                {t('Ask for a revision')}
              </button>
            )}
          </div>
          {autoAcceptAt && (
            <p className="text-[12px] font-medium leading-relaxed text-muted">
              {t('No answer by')} {formatMoment(autoAcceptAt)} {t('counts as accepted.')}
            </p>
          )}
        </div>
      )}

      {/* The worker's side of the same wait. */}
      {isAwaitingAcceptance && !canAccept && (
        <p className="mt-[12px] text-[12px] font-medium leading-relaxed text-muted">
          {t('Waiting for the client to accept the work.')}
          {autoAcceptAt ? ` ${t('By itself on')} ${formatMoment(autoAcceptAt)}.` : ''}
        </p>
      )}

      {/* Money still due: paying is the acceptance, so only the revision answer is offered here. */}
      {isLocked && canAskRevision && (
        <button type="button" onClick={() => openPanel(order.id, 'revision')} className={`mt-[10px] w-full ${chatActionPlainClass}`}>
          {t('Ask for a revision')}
        </button>
      )}

      {canSend && <SendLinkForm onSend={(body) => add.mutate(body)} isSending={add.isPending} />}
    </article>
  );
}
