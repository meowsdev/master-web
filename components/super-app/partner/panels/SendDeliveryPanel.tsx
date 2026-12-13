'use client';

import { useState } from 'react';
import { HugeiconsIcon } from '@hugeicons/react';
import { Link01Icon, LockIcon } from '@hugeicons/core-free-icons';
import { SidePanelShell } from '@/components/modals/SidePanelShell';
import { formatTaka } from '@/components/modals/place-order/format-taka';
import { useOrderDelivery } from '@/hooks/useOrderDelivery';
import { Order } from '@/types/order.types';

const formatSentAt = (isoDate: string) =>
  new Date(isoDate).toLocaleString('en-GB', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });

/*
<<<<<<< Updated upstream
 * "কাজের লিঙ্ক পাঠান" from the + menu (owner, 2026-12-12): the same delivery as the chat card, reachable when the
=======
 * "Send the work link" from the + menu (owner, 2026-12-12): the same delivery as the chat card, reachable when the
>>>>>>> Stashed changes
 * card has scrolled out of sight. It sends the link and lists what was already sent; the client still cannot open
 * a link before the payment is complete (the server masks it).
 */
export function SendDeliveryPanel({ order, userId, onClose }: { order: Order; userId: string; onClose: () => void }) {
  const { isDigital, items, isLocked, dueAmount, canAdd, add } = useOrderDelivery(order, userId);
  const [link, setLink] = useState('');
  const [note, setNote] = useState('');
  const isReady = /^https?:\/\/\S+$/i.test(link.trim());

  const submit = () => {
    if (!isReady) return;
    add.mutate(
      { link: link.trim(), ...(note.trim() ? { note: note.trim() } : {}) },
      {
        onSuccess: () => {
          setLink('');
          setNote('');
          onClose();
        },
      },
    );
  };

  return (
    <SidePanelShell title="Work delivery" onClose={onClose}>
      {!isDigital ? (
        <p className="text-[13px] font-medium leading-relaxed text-muted">This order is not a digital service, so no link needs to be sent here.</p>
      ) : (
        <>
          <p className="text-[13px] font-medium leading-relaxed text-muted">
<<<<<<< Updated upstream
            কাজ শেষ হলে ড্রাইভ বা ডকুমেন্টের লিঙ্ক এখান থেকে পাঠান। পেমেন্ট সম্পন্ন না হলে ক্লায়েন্ট লিঙ্কটি দেখতে পাবেন, কিন্তু খুলতে পারবেন না।
=======
            When the work is done, send the drive or document link from here. Until the payment is complete the client sees the link but cannot open it.
>>>>>>> Stashed changes
          </p>

          {items.length > 0 && (
            <ul className="mt-[16px] flex flex-col gap-[10px]">
              {items.map((item) => (
                <li key={item.id} className="rounded-[12px] border border-line p-[12px]">
                  {item.note && (
                    <p className="whitespace-pre-line text-[13px] font-medium leading-relaxed text-ink [overflow-wrap:anywhere]">{item.note}</p>
                  )}
                  {item.link ? (
                    <a
                      href={item.link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-[6px] flex items-center gap-[8px] text-[14px] font-semibold text-primary [overflow-wrap:anywhere]"
                    >
                      <HugeiconsIcon icon={Link01Icon} size={18} className="shrink-0" />
                      <span className="min-w-0">Open the link</span>
                    </a>
                  ) : (
                    <p className="mt-[6px] flex items-center gap-[8px] text-[13px] font-medium text-muted">
                      <HugeiconsIcon icon={LockIcon} size={18} className="shrink-0" />
                      <span className="min-w-0">It opens once the payment is complete</span>
                    </p>
                  )}
                  <time className="mt-[6px] block text-[12px] font-medium text-muted">{formatSentAt(item.createdAt)}</time>
                </li>
              ))}
            </ul>
          )}

          {isLocked && items.length > 0 && (
            <p className="mt-[12px] rounded-[10px] bg-[#fff4e5] px-[12px] py-[8px] text-[12px] font-medium leading-relaxed text-[#b7791f]">
              The link opens once the remaining {formatTaka(dueAmount)} is paid.
            </p>
          )}

          {canAdd && (
            <>
              <p className="mt-[20px] text-[15px] font-semibold text-ink">New link</p>
              <input
                value={link}
                onChange={(event) => setLink(event.target.value.slice(0, 500))}
                placeholder="https://drive.google.com/..."
                aria-label="Work link"
                className="mt-[10px] w-full rounded-[8px] border border-line p-[10px] text-[14px] font-medium text-ink outline-none placeholder:text-muted focus:border-primary"
              />
              <p className="mt-[16px] text-[15px] font-semibold text-ink">What you did</p>
              <textarea
                value={note}
                onChange={(event) => setNote(event.target.value.slice(0, 500))}
                rows={5}
                placeholder={'Write it as points\n- login page\n- admin panel'}
                aria-label="Work description"
                className="mt-[10px] w-full resize-y rounded-[8px] border border-line p-[10px] text-[14px] font-medium leading-relaxed text-ink outline-none placeholder:text-muted focus:border-primary"
              />
<<<<<<< Updated upstream
              <p className="mt-[6px] text-[12px] font-medium text-muted">ক্লায়েন্ট এটা পড়তে পারবেন; শুধু লিঙ্কটি পেমেন্টের আগে খুলবে না।</p>
=======
              <p className="mt-[6px] text-[12px] font-medium text-muted">The client can read this; only the link stays closed until payment.</p>
>>>>>>> Stashed changes
              <div className="mt-[24px] flex justify-center">
                <button
                  type="button"
                  onClick={submit}
                  disabled={!isReady || add.isPending}
                  className="cursor-pointer rounded-[8px] bg-primary px-[20px] py-[8px] text-[14px] font-semibold text-white transition-colors hover:bg-primary/90 disabled:cursor-not-allowed disabled:bg-primary-disabled"
                >
<<<<<<< Updated upstream
                  {add.isPending ? 'পাঠানো হচ্ছে...' : 'ক্লায়েন্টের কাছে পাঠান'}
=======
                  {add.isPending ? 'Sending...' : 'Send to the client'}
>>>>>>> Stashed changes
                </button>
              </div>
            </>
          )}
        </>
      )}
    </SidePanelShell>
  );
}
