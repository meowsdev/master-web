'use client';

import { formatTaka } from '@/components/modals/place-order/format-taka';
import { useT } from '@/lib/i18n';
import type { DueCashPayment } from '@/services/partner-wallet.service';
import { formatLongDate } from './earnings-format';
import { roleLabelsFor } from '@/lib/role-labels';
import { paymentMethodLabelsFor } from '@/lib/payment-labels';

const METHOD_LABEL = paymentMethodLabelsFor('CASH', 'BKASH', 'NAGAD', 'CARD');
const STATUS_LABEL = { PENDING: 'Pending', CONFIRMED: 'Deposited', REJECTED: 'Rejected' } as const;
/** Waiting = warning amber, done = primary, rejected = danger (palette exceptions in CLAUDE.md). */
const STATUS_CLASS = { PENDING: 'bg-[#fff4e5] text-[#b7791f]', CONFIRMED: 'bg-secondary text-ink', REJECTED: 'bg-[#fdecec] text-[#d64545]' } as const;
const ROLE_LABEL = roleLabelsFor('ADMIN', 'COUNSELOR');

const person = (who: { name: string | null; role: string } | null) => (who ? `${ROLE_LABEL[who.role] ?? ''} ${who.name ?? ''}`.trim() : 'Admin');

/*
 * "Payment history" (owner, 2026-12-09): what a partner paid the company for their due, online and in cash, newest first.
 * The same rows for the partner (earnings page) and for staff (member details), where a waiting cash payment they
 * may answer also has "I received the money" / "I did not get it". Online payments are recorded from the 2026-12-09 deploy on.
 */
export function DuePaymentHistory({ payments, onDecide, isDeciding = false }: {
  payments: DueCashPayment[];
  /** Staff only: accept or reject a waiting cash payment. */
  onDecide?: (id: string, isReceived: boolean) => void;
  isDeciding?: boolean;
}) {
  const t = useT();

  return (
    <ul className="flex flex-col gap-[8px]">
      {payments.map((payment) => {
        const method = payment.method ?? 'CASH';
        const isCash = method === 'CASH';
        return (
          <li key={payment.id} className="rounded-[12px] border border-line bg-white p-[10px]">
            <div className="flex items-center justify-between gap-[8px]">
              <span className="text-[15px] font-semibold text-ink">{formatTaka(payment.amount)}</span>
              <span className={`rounded-full px-[8px] py-[1px] text-[11px] font-semibold ${STATUS_CLASS[payment.status]}`}>{t(STATUS_LABEL[payment.status])}</span>
            </div>
            <p className="mt-[2px] text-[12px] font-medium text-muted">
              {t(METHOD_LABEL[method])}
              {isCash && payment.status === 'PENDING' ? ` · ${t('goes to')}: ${person(payment.receiver)}` : ''}
              {payment.referenceCode ? ` · #${payment.referenceCode}` : ''} · {formatLongDate(payment.createdAt)}
            </p>
            {isCash && payment.reviewedBy && (
              <p className="text-[12px] font-medium text-ink">
                {payment.status === 'CONFIRMED' ? t('Accepted by') : t('Rejected by')}: {person(payment.reviewedBy)}
                {payment.reviewedAt ? ` · ${formatLongDate(payment.reviewedAt)}` : ''}
              </p>
            )}
            {payment.status === 'REJECTED' && payment.reviewNote && <p className="text-[12px] font-medium text-[#d64545]">{t('Reason')}: {payment.reviewNote}</p>}
            {onDecide && payment.canDecide && (
              <div className="mt-[8px] flex gap-[8px]">
                <button
                  type="button"
                  disabled={isDeciding}
                  onClick={() => onDecide(payment.id, true)}
                  className="h-[40px] flex-1 cursor-pointer rounded-[10px] bg-primary text-[14px] font-semibold text-white hover:bg-primary/90 disabled:cursor-not-allowed disabled:bg-primary-disabled"
                >
                  {t('I received the money')}
                </button>
                <button
                  type="button"
                  disabled={isDeciding}
                  onClick={() => {
                    if (window.confirm(`${t('Did you not get')} ${formatTaka(payment.amount)}? ${t('The request will be cancelled and the due stays as it is.')}`)) onDecide(payment.id, false);
                  }}
                  className="h-[40px] cursor-pointer rounded-[10px] border border-chip bg-white px-[16px] text-[14px] font-semibold text-ink disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {t('I did not get it')}
                </button>
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
