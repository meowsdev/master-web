'use client';

import { formatTaka } from '@/components/modals/place-order/format-taka';
import { useDecideDueCash, useOrderDueCash } from '@/hooks/useDueCash';
import { useAuthStore } from '@/store/useAuthStore';
import { Section } from '../admin/member/MemberParts';

const STATUS_TEXT = { PENDING: 'অপেক্ষায়', CONFIRMED: 'গ্রহণ করা হয়েছে', REJECTED: 'বাতিল' } as const;
const STATUS_CLASS = { PENDING: 'text-[#b7791f]', CONFIRMED: 'text-primary', REJECTED: 'text-[#d64545]' } as const;
const ROLE_TEXT: Record<string, string> = { ADMIN: 'অ্যাডমিন', COUNSELOR: 'কাউন্সিলর' };

const formatWhen = (iso: string) =>
  new Date(iso).toLocaleString('bn-BD-u-nu-latn', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });

/*
 * Staff, in an order's details (owner, 2026-12-09): cash the provider paid for this order's due. A waiting one has
 * "টাকা পেয়েছি" / "পাইনি" for the order's counselor (or an admin); an accepted one says who took it and when.
 * Nothing shows for an order with none.
 */
export function OrderDueCashSection({ orderId }: { orderId: string }) {
  const staffId = useAuthStore((state) => state.user?.id);
  const { data: payments = [] } = useOrderDueCash(staffId, orderId);
  const decide = useDecideDueCash(staffId, orderId);
  if (payments.length === 0) return null;

  return (
    <Section title="ক্যাশ জমা (প্রোভাইডারের ডিউ)">
      <ul className="flex flex-col gap-[8px]">
        {payments.map((payment) => (
          <li key={payment.id} className="rounded-[10px] border border-line bg-white p-[10px]">
            <div className="flex items-center justify-between gap-[8px]">
              <span className="text-[15px] font-semibold text-ink">{formatTaka(payment.amount)}</span>
              <span className={`text-[12px] font-semibold ${STATUS_CLASS[payment.status]}`}>{STATUS_TEXT[payment.status]}</span>
            </div>
            <p className="mt-[2px] text-[12px] font-medium text-muted">প্রোভাইডার দিয়েছেন: {formatWhen(payment.createdAt)}</p>
            {payment.status === 'PENDING' && (
              <p className="text-[12px] font-medium text-muted">যাবে: {payment.receiver ? `${ROLE_TEXT[payment.receiver.role] ?? ''} ${payment.receiver.name ?? ''}`.trim() : 'অ্যাডমিন'}</p>
            )}
            {payment.reviewedBy && payment.reviewedAt && (
              <p className="text-[12px] font-semibold text-ink">
                {payment.status === 'CONFIRMED' ? 'গ্রহণ করেছেন' : 'বাতিল করেছেন'}: {ROLE_TEXT[payment.reviewedBy.role] ?? ''} {payment.reviewedBy.name ?? ''} · {formatWhen(payment.reviewedAt)}
              </p>
            )}
            {payment.canDecide && (
              <div className="mt-[8px] flex gap-[8px]">
                <button
                  type="button"
                  disabled={decide.isPending}
                  onClick={() => decide.mutate({ id: payment.id, isReceived: true })}
                  className="h-[40px] flex-1 cursor-pointer rounded-[10px] bg-primary text-[14px] font-semibold text-white hover:bg-primary/90 disabled:cursor-not-allowed disabled:bg-primary-disabled"
                >
                  টাকা পেয়েছি
                </button>
                <button
                  type="button"
                  disabled={decide.isPending}
                  onClick={() => {
                    if (window.confirm(`${formatTaka(payment.amount)} পাননি? রিকোয়েস্ট বাতিল হবে, ডিউ যেমন আছে থাকবে।`)) decide.mutate({ id: payment.id, isReceived: false });
                  }}
                  className="h-[40px] cursor-pointer rounded-[10px] border border-chip bg-white px-[16px] text-[14px] font-semibold text-ink disabled:cursor-not-allowed disabled:opacity-50"
                >
                  পাইনি
                </button>
              </div>
            )}
          </li>
        ))}
      </ul>
    </Section>
  );
}
