'use client';

import { useState } from 'react';
import { HugeiconsIcon } from '@hugeicons/react';
import { Link01Icon, LockIcon } from '@hugeicons/core-free-icons';
import { SidePanelShell } from '@/components/modals/SidePanelShell';
import { formatTaka } from '@/components/modals/place-order/format-taka';
import { useOrderDelivery } from '@/hooks/useOrderDelivery';
import { Order } from '@/types/order.types';

const formatSentAt = (isoDate: string) =>
  new Date(isoDate).toLocaleString('bn-BD-u-nu-latn', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });

/*
 * "কাজের লিঙ্ক পাঠান" from the + menu (owner, 2026-12-12): the same delivery as the chat card, reachable when the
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
    <SidePanelShell title="কাজের ডেলিভারি" onClose={onClose}>
      {!isDigital ? (
        <p className="text-[13px] font-medium leading-relaxed text-muted">এই অর্ডারটি ডিজিটাল সার্ভিসের নয়, তাই এখানে লিঙ্ক পাঠানোর দরকার নেই।</p>
      ) : (
        <>
          <p className="text-[13px] font-medium leading-relaxed text-muted">
            কাজ শেষ হলে ড্রাইভ বা ডকুমেন্টের লিঙ্ক এখান থেকে পাঠান। পেমেন্ট সম্পন্ন না হলে ক্লায়েন্ট লিঙ্কটি দেখতে পাবেন, কিন্তু খুলতে পারবেন না।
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
                      <span className="min-w-0">লিঙ্কটি খুলুন</span>
                    </a>
                  ) : (
                    <p className="mt-[6px] flex items-center gap-[8px] text-[13px] font-medium text-muted">
                      <HugeiconsIcon icon={LockIcon} size={18} className="shrink-0" />
                      <span className="min-w-0">পেমেন্ট সম্পন্ন হলে খুলবে</span>
                    </p>
                  )}
                  <time className="mt-[6px] block text-[12px] font-medium text-muted">{formatSentAt(item.createdAt)}</time>
                </li>
              ))}
            </ul>
          )}

          {isLocked && items.length > 0 && (
            <p className="mt-[12px] rounded-[10px] bg-[#fff4e5] px-[12px] py-[8px] text-[12px] font-medium leading-relaxed text-[#b7791f]">
              বাকি {formatTaka(dueAmount)} পেমেন্ট সম্পন্ন করলে লিঙ্কটি খুলে যাবে।
            </p>
          )}

          {canAdd && (
            <>
              <p className="mt-[20px] text-[15px] font-semibold text-ink">নতুন লিঙ্ক</p>
              <input
                value={link}
                onChange={(event) => setLink(event.target.value.slice(0, 500))}
                placeholder="https://drive.google.com/..."
                aria-label="কাজের লিঙ্ক"
                className="mt-[10px] w-full rounded-[8px] border border-line p-[10px] text-[14px] font-medium text-ink outline-none placeholder:text-muted focus:border-primary"
              />
              <p className="mt-[16px] text-[15px] font-semibold text-ink">কী কী কাজ করেছেন</p>
              <textarea
                value={note}
                onChange={(event) => setNote(event.target.value.slice(0, 500))}
                rows={5}
                placeholder={'পয়েন্ট আকারে লিখুন\n- লগইন পেজ\n- অ্যাডমিন প্যানেল'}
                aria-label="কাজের বিবরণ"
                className="mt-[10px] w-full resize-y rounded-[8px] border border-line p-[10px] text-[14px] font-medium leading-relaxed text-ink outline-none placeholder:text-muted focus:border-primary"
              />
              <p className="mt-[6px] text-[12px] font-medium text-muted">ক্লায়েন্ট এটা পড়তে পারবেন; শুধু লিঙ্কটি পেমেন্টের আগে খুলবে না।</p>
              <div className="mt-[24px] flex justify-center">
                <button
                  type="button"
                  onClick={submit}
                  disabled={!isReady || add.isPending}
                  className="cursor-pointer rounded-[8px] bg-primary px-[20px] py-[8px] text-[14px] font-semibold text-white transition-colors hover:bg-primary/90 disabled:cursor-not-allowed disabled:bg-primary-disabled"
                >
                  {add.isPending ? 'পাঠানো হচ্ছে...' : 'ক্লায়েন্টের কাছে পাঠান'}
                </button>
              </div>
            </>
          )}
        </>
      )}
    </SidePanelShell>
  );
}
