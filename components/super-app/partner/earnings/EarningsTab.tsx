'use client';

import { ReactNode } from 'react';
import { useT } from '@/lib/i18n';
import { formatTaka } from '@/components/modals/place-order/format-taka';
import { usePartnerEarnings } from '@/hooks/usePartnerEarnings';
import { formatLongDate, formatMonthLabel, formatNumber } from './earnings-format';
import { StatTile } from './StatTile';
import { WithdrawCard } from './WithdrawCard';
import { PayDueCard } from './PayDueCard';
import { DuePaymentHistory } from './DuePaymentHistory';
import { useMyDuePayments } from '@/hooks/useDueCash';

import { LoadingState } from '@/components/ui/BrandLoader';
const sectionTitleClass = 'mb-[8px] mt-[22px] text-[13px] font-semibold uppercase tracking-[0.4px] text-muted';

function Message({ children, isError = false }: { children: ReactNode; isError?: boolean }) {
  const t = useT();

  return <p className={`text-[14px] font-medium ${isError ? 'text-[#d64545]' : 'text-muted'}`}>{typeof children === 'string' ? t(children) : children}</p>;
}

/*
 * "Earnings": what the partner has earned. A job's income is its bill minus the approved parts / costs and the platform's
 * commission, plus the tip (the parts money is paid back, so it is not income).
 * Totals at the top, then the last six months, then each recent job.
 */
export function EarningsTab({ userId }: { userId: string }) {
  const t = useT();
  const { data, isLoading, isError } = usePartnerEarnings(userId, true);
  if (isLoading) return <LoadingState label={t('Loading the earnings')} />;
  if (isError || !data) return <Message isError>{t('The earnings could not be loaded.')}</Message>;

  const { summary, monthly, transactions } = data;
  const change = summary.thisMonth - summary.lastMonth;

  return (
    <div className="pb-[24px]">
      {/* What they owe first (Pay Now lands here), then their balance and withdrawing. */}
      <PayDueCard userId={userId} />
      <WithdrawCard userId={userId} wallet={data.wallet} />
      <PayHistoryCard userId={userId} />

      {/* What they actually kept: the same three bands as the balance card above, in the brand's soft green. */}
      <div className="rounded-[14px] bg-secondary p-[16px]">
        <p className="text-[11px] font-semibold uppercase tracking-[0.4px] text-ink/70">{t('Net income')}</p>
        <p className="mt-[2px] text-[28px] font-semibold leading-none tracking-[-0.6px] text-ink">{formatTaka(summary.netIncome)}</p>
        <p className="mt-[8px] text-[12px] font-medium text-ink/70">
          {formatNumber(summary.completedOrders)} {t('jobs · tips in, parts and commission out')}
        </p>
      </div>

      <div className="mt-[12px] grid grid-cols-2 gap-[8px]">
        <StatTile
          label={t('This month')}
          value={formatTaka(summary.thisMonth)}
          hint={summary.lastMonth > 0 || summary.thisMonth > 0 ? `${change >= 0 ? '+' : ''}${formatTaka(change)} ${t('vs last month')}` : undefined}
        />
        <StatTile label={t('Expected income')} value={formatTaka(summary.expectedEarnings)} hint={`${formatNumber(summary.activeOrders)} ${t('running jobs')}`} />
        <StatTile label={t('Average order')} value={formatTaka(summary.averageOrderValue)} />
        <StatTile label={t('Tips')} value={formatTaka(summary.tips)} />
        <StatTile label={t('Cash income')} value={formatTaka(summary.cashIncome)} hint={t('Taken on site')} />
        <StatTile label={t('Online income')} value={formatTaka(summary.onlineIncome)} hint={t('In your balance')} />
        <StatTile label={t('Commission')} value={formatTaka(summary.commissionPaid)} />
        <StatTile label={t('Parts / costs')} value={formatTaka(summary.costsTotal ?? 0)} hint={t('Spent on the job, not income')} />
        <StatTile
          label={t('Due')}
          value={summary.dueAmount > 0 ? formatTaka(summary.dueAmount) : t('None')}
          hint={summary.dueAmount > 0 ? 'Commission on cash jobs' : undefined}
          tone={summary.dueAmount > 0 ? 'danger' : 'normal'}
        />
      </div>

      <p className={sectionTitleClass}>{t('Month by month')}</p>
      <ul className="divide-y divide-line rounded-[12px] border border-line bg-white">
        {[...monthly].reverse().map((row) => (
          <li key={row.month} className="flex items-center justify-between gap-[12px] px-[12px] py-[10px]">
            <span className="flex flex-col">
              <span className="text-[14px] font-semibold text-ink">{formatMonthLabel(row.month)}</span>
              <span className="text-[12px] font-medium text-muted">
                {formatNumber(row.orders)} {t('jobs')} · {t('commission')} {formatTaka(row.commission)}
                {(row.costs ?? 0) > 0 && <> · {t('parts')} {formatTaka(row.costs ?? 0)}</>}
              </span>
            </span>
            <span className={`text-[15px] font-semibold ${row.net > 0 ? 'text-primary' : 'text-muted'}`}>{formatTaka(row.net)}</span>
          </li>
        ))}
      </ul>

      <p className={sectionTitleClass}>{t('Recent transactions')}</p>
      {transactions.length === 0 ? (
        <p className="rounded-[12px] bg-surface p-[14px] text-[13px] font-medium text-muted">{t('No finished jobs yet.')}</p>
      ) : (
        <ul className="flex flex-col gap-[8px]">
          {transactions.map((row) => (
            <li key={row.orderId} className="rounded-[12px] border border-line bg-white p-[12px]">
              <div className="flex items-start justify-between gap-[12px]">
                <span className="flex min-w-0 flex-col">
                  <span className="truncate text-[14px] font-semibold text-ink">{row.serviceName}</span>
                  <span className="text-[12px] font-medium text-muted">
                    #{row.referenceCode} · {formatLongDate(row.completedAt)}
                  </span>
                </span>
                <span className="flex shrink-0 flex-col items-end gap-[4px]">
                  <span className="text-[15px] font-semibold text-primary">{formatTaka(row.net)}</span>
                  <span className="rounded-full bg-surface px-[8px] py-[1px] text-[11px] font-semibold text-ink">{t(row.paymentMode === 'CASH' ? 'Cash' : 'Online')}</span>
                </span>
              </div>
              <p className="mt-[6px] text-[12px] font-medium text-muted">
                {t('Bill')} {formatTaka(row.billed)}
                {(row.costs ?? 0) > 0 && <> − {t('parts')} {formatTaka(row.costs ?? 0)}</>} − {t('commission')} {formatTaka(row.commission)} ({formatNumber(row.commissionRate, 2)}%)
                {row.tip > 0 && <> + {t('tip')} {formatTaka(row.tip)}</>}
              </p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** "Payment history": what they paid the company for their due, online and in cash (owner, 2026-12-09). */
function PayHistoryCard({ userId }: { userId: string }) {
  const t = useT();
  const { data: payments = [] } = useMyDuePayments(userId);
  if (payments.length === 0) return null;
  return (
    <div className="mb-[12px] rounded-[14px] border border-line bg-white p-[16px]">
      <p className="mb-[8px] text-[13px] font-semibold uppercase tracking-[0.4px] text-muted">{t('Dues paid')}</p>
      <DuePaymentHistory payments={payments} />
    </div>
  );
}
