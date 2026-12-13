'use client';

import { formatTaka } from '@/components/modals/place-order/format-taka';
import { useDecideDueCash, useOrderDueCash } from '@/hooks/useDueCash';
import { useAuthStore } from '@/store/useAuthStore';
import { Section } from '../admin/member/MemberParts';
import { chatActionClass } from './chat-action';

const STATUS_TEXT = { PENDING: 'Waiting', CONFIRMED: 'Accepted', REJECTED: 'Rejected' } as const;
const STATUS_CLASS = { PENDING: 'text-[#b7791f]', CONFIRMED: 'text-primary', REJECTED: 'text-[#d64545]' } as const;
const ROLE_TEXT: Record<string, string> = { ADMIN: 'Admin', COUNSELOR: 'Counselor' };

const formatWhen = (iso: string) =>
  new Date(iso).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });

/*
 * Staff, in an order's details (owner, 2026-12-09): cash the partner paid for this order's due. A waiting one has
<<<<<<< Updated upstream
 * "টাকা পেয়েছি" / "পাইনি" for the order's counselor (or an admin); an accepted one says who took it and when.
=======
 * "I received the money" / "I did not get it" for the order's counselor (or an admin); an accepted one says who took it and when.
>>>>>>> Stashed changes
 * Nothing shows for an order with none.
 */
export function OrderDueCashSection({ orderId }: { orderId: string }) {
  const staffId = useAuthStore((state) => state.user?.id);
  const { data: payments = [] } = useOrderDueCash(staffId, orderId);
  const decide = useDecideDueCash(staffId, orderId);
  if (payments.length === 0) return null;

  return (
<<<<<<< Updated upstream
    <Section title="ক্যাশ জমা (পার্টনারের ডিউ)">
=======
    <Section title="Cash deposit (the partner’s due)">
>>>>>>> Stashed changes
      <ul className="flex flex-col gap-[8px]">
        {payments.map((payment) => (
          <li key={payment.id} className="rounded-[10px] border border-line bg-white p-[10px]">
            <div className="flex items-center justify-between gap-[8px]">
              <span className="text-[15px] font-semibold text-ink">{formatTaka(payment.amount)}</span>
              <span className={`text-[12px] font-semibold ${STATUS_CLASS[payment.status]}`}>{STATUS_TEXT[payment.status]}</span>
            </div>
<<<<<<< Updated upstream
            <p className="mt-[2px] text-[12px] font-medium text-muted">পার্টনার দিয়েছেন: {formatWhen(payment.createdAt)}</p>
=======
            <p className="mt-[2px] text-[12px] font-medium text-muted">Paid by the partner: {formatWhen(payment.createdAt)}</p>
>>>>>>> Stashed changes
            {payment.status === 'PENDING' && (
              <p className="text-[12px] font-medium text-muted">Goes to: {payment.receiver ? `${ROLE_TEXT[payment.receiver.role] ?? ''} ${payment.receiver.name ?? ''}`.trim() : 'Admin'}</p>
            )}
            {payment.reviewedBy && payment.reviewedAt && (
              <p className="text-[12px] font-semibold text-ink">
                {payment.status === 'CONFIRMED' ? 'Accepted by' : 'Rejected by'}: {ROLE_TEXT[payment.reviewedBy.role] ?? ''} {payment.reviewedBy.name ?? ''} · {formatWhen(payment.reviewedAt)}
              </p>
            )}
            {payment.canDecide && (
              <div className="mt-[8px] flex gap-[8px]">
                <button
                  type="button"
                  disabled={decide.isPending}
                  onClick={() => decide.mutate({ id: payment.id, isReceived: true })}
                  className={`flex-1 ${chatActionClass}`}
                >
                  Money received
                </button>
                <button
                  type="button"
                  disabled={decide.isPending}
                  onClick={() => {
                    if (window.confirm(`Did you not receive ${formatTaka(payment.amount)}? The request is rejected and the due stays as it is.`)) decide.mutate({ id: payment.id, isReceived: false });
                  }}
                  className="h-[40px] cursor-pointer rounded-[10px] border border-chip bg-white px-[16px] text-[14px] font-semibold text-ink disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Not received
                </button>
              </div>
            )}
          </li>
        ))}
      </ul>
    </Section>
  );
}
