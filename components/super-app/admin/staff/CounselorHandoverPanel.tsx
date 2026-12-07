'use client';

import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { SidePanelShell } from '@/components/modals/SidePanelShell';
import { LoadingState } from '@/components/ui/BrandLoader';
import { fieldControlClass } from '@/components/modals/place-order/OrderField';
import { useHandoverOrder, useOrderCounselors } from '@/hooks/useOrderCounselors';
import { orderCounselorService, OrderCounselorChange } from '@/services/order-counselor.service';
import { Order } from '@/types/order.types';

const KIND_LABEL: Record<OrderCounselorChange['kind'], string> = {
  AUTO: 'নিজে থেকে (সবচেয়ে কম অর্ডার)',
  OWN: 'নিজে অর্ডার তৈরি করেছেন',
  HANDOVER: 'হ্যান্ডওভার',
  REBALANCE: 'আগের কাউন্সেলরের অ্যাকাউন্ট বন্ধ',
};

const when = (iso: string) => new Date(iso).toLocaleString('bn-BD-u-nu-latn', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });

/* Give an order to another counselor (with an optional reason), and see who held it before. */
export function CounselorHandoverPanel({ userId, orderId, onClose }: { userId: string; orderId: string; onClose: () => void }) {
  const queryClient = useQueryClient();
  const { data: counselors = [], isLoading } = useOrderCounselors(userId);
  const { data: history = [] } = useQuery({ queryKey: ['order-counselor-history', orderId], queryFn: () => orderCounselorService.history(orderId) });
  const handover = useHandoverOrder(userId);
  const [chosen, setChosen] = useState<string | null>(null);
  const [reason, setReason] = useState('');
  const order = queryClient.getQueryData<Order[]>(['admin-orders', userId])?.find((o) => o.id === orderId);
  const currentId = order?.counselorId ?? history[0]?.to?.id ?? null;
  const choices = counselors.filter((c) => c.isActive && c.id !== currentId);

  return (
    <SidePanelShell title="অর্ডার হ্যান্ডওভার" onClose={onClose}>
      {isLoading && <LoadingState />}
      {!isLoading && choices.length === 0 && <p className="text-[14px] font-medium text-muted">হ্যান্ডওভার করার মতো আর কোনো চালু কাউন্সেলর নেই।</p>}
      {choices.length > 0 && (
        <>
          <p className="mb-[8px] text-[13px] font-medium text-muted">কাকে দেবেন? পাশে তার চলমান অর্ডারের সংখ্যা।</p>
          <div className="overflow-hidden rounded-[14px] border border-line bg-white">
            {choices.map((c) => (
              <label key={c.id} className="flex cursor-pointer items-center gap-[12px] border-t border-line px-[14px] py-[10px] first:border-t-0">
                <input type="radio" name="counselor" checked={chosen === c.id} onChange={() => setChosen(c.id)} className="size-[16px] accent-primary" />
                <span className="min-w-0 flex-1 truncate text-[14px] font-semibold text-ink">
                  {c.name ?? 'নাম নেই'}
                  {c.isPaused && <span className="ml-[6px] text-[12px] font-medium text-[#b7791f]">নতুন অর্ডার বন্ধ</span>}
                </span>
                <span className="text-[13px] font-semibold text-muted">{c.runningOrders}</span>
              </label>
            ))}
          </div>
          <input value={reason} onChange={(event) => setReason(event.target.value)} maxLength={300} placeholder="কারণ (ঐচ্ছিক)" className={`${fieldControlClass} mt-[12px] h-[40px] w-full rounded-[10px] border border-line px-[12px]`} />
          <div className="mt-[16px] flex justify-center">
            <button
              type="button"
              disabled={!chosen || handover.isPending}
              onClick={() => chosen && handover.mutate({ orderId, counselorId: chosen, reason: reason.trim() || undefined }, { onSuccess: onClose })}
              className="h-[40px] cursor-pointer rounded-[10px] bg-primary px-[20px] text-[14px] font-semibold text-white hover:bg-primary/90 disabled:cursor-not-allowed disabled:bg-primary-disabled"
            >
              {handover.isPending ? 'হচ্ছে...' : 'হ্যান্ডওভার করুন'}
            </button>
          </div>
        </>
      )}

      {history.length > 0 && (
        <section className="mt-[24px]">
          <p className="mb-[8px] text-[14px] font-semibold text-ink">আগের কাউন্সেলর</p>
          <ul className="flex flex-col gap-[8px]">
            {history.map((h) => (
              <li key={h.id} className="rounded-[10px] border border-line bg-white px-[12px] py-[8px] text-[13px] font-medium text-muted">
                <span className="font-semibold text-ink">{h.from?.name ?? '—'} → {h.to?.name ?? '—'}</span>
                <span className="block">{KIND_LABEL[h.kind]}{h.actor && h.kind === 'HANDOVER' ? ` · ${h.actor.name ?? ''}` : ''} · {when(h.createdAt)}</span>
                {h.reason && <span className="block text-ink">{h.reason}</span>}
              </li>
            ))}
          </ul>
        </section>
      )}
    </SidePanelShell>
  );
}
