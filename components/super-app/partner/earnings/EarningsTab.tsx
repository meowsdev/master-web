'use client';

import { ReactNode } from 'react';
import { formatTaka } from '@/components/modals/place-order/format-taka';
import { usePartnerEarnings } from '@/hooks/usePartnerEarnings';
<<<<<<< Updated upstream
import { bnDate, bnMonth, bnNumber } from './earnings-format';
=======
import { formatLongDate, formatMonthLabel, formatNumber } from './earnings-format';
>>>>>>> Stashed changes
import { StatTile } from './StatTile';
import { WithdrawCard } from './WithdrawCard';
import { PayDueCard } from './PayDueCard';
import { DuePaymentHistory } from './DuePaymentHistory';
import { useMyDuePayments } from '@/hooks/useDueCash';

import { LoadingState } from '@/components/ui/BrandLoader';
const sectionTitleClass = 'mb-[8px] mt-[22px] text-[13px] font-semibold uppercase tracking-[0.4px] text-muted';

function Message({ children, isError = false }: { children: ReactNode; isError?: boolean }) {
  return <p className={`text-[14px] font-medium ${isError ? 'text-[#d64545]' : 'text-muted'}`}>{children}</p>;
}

/*
<<<<<<< Updated upstream
 * "আয়": what the partner has earned. A job's income is its bill minus the approved parts / costs and the platform's
=======
 * "Earnings": what the partner has earned. A job's income is its bill minus the approved parts / costs and the platform's
>>>>>>> Stashed changes
 * commission, plus the tip (the parts money is paid back, so it is not income).
 * Totals at the top, then the last six months, then each recent job.
 */
export function EarningsTab({ userId }: { userId: string }) {
  const { data, isLoading, isError } = usePartnerEarnings(userId, true);
<<<<<<< Updated upstream
  if (isLoading) return <LoadingState label="আয়ের হিসাব লোড হচ্ছে" />;
  if (isError || !data) return <Message isError>আয়ের হিসাব লোড করা যায়নি।</Message>;
=======
  if (isLoading) return <LoadingState label="Loading the earnings" />;
  if (isError || !data) return <Message isError>The earnings could not be loaded.</Message>;
>>>>>>> Stashed changes

  const { summary, monthly, transactions } = data;
  const change = summary.thisMonth - summary.lastMonth;

  return (
    <div className="pb-[24px]">
      {/* What they owe first (Pay Now lands here), then their balance and withdrawing. */}
      <PayDueCard userId={userId} />
      <WithdrawCard userId={userId} wallet={data.wallet} />
      <PayHistoryCard userId={userId} />

      <div className="rounded-[14px] bg-secondary p-[16px]">
        <p className="text-[13px] font-semibold text-ink">Total net income</p>
        <p className="mt-[2px] text-[28px] font-semibold tracking-[-0.6px] text-ink">{formatTaka(summary.netIncome)}</p>
        <p className="mt-[4px] text-[12px] font-medium text-ink">
          From {formatNumber(summary.completedOrders)} finished jobs, after parts and commission, tips included
        </p>
      </div>

      <div className="mt-[12px] grid grid-cols-2 gap-[8px]">
        <StatTile
          label="This month"
          value={formatTaka(summary.thisMonth)}
          hint={summary.lastMonth > 0 || summary.thisMonth > 0 ? `${change >= 0 ? '+' : ''}${formatTaka(change)} against last month` : undefined}
        />
        <StatTile label="Expected income" value={formatTaka(summary.expectedEarnings)} hint={`${formatNumber(summary.activeOrders)} running jobs`} />
        <StatTile label="Average order value" value={formatTaka(summary.averageOrderValue)} />
        <StatTile label="Tips" value={formatTaka(summary.tips)} />
        <StatTile label="Income taken in cash" value={formatTaka(summary.cashIncome)} hint="Paid by the client on site" />
        <StatTile label="Income taken online" value={formatTaka(summary.onlineIncome)} hint="Added to the balance" />
        <StatTile label="Platform commission" value={formatTaka(summary.commissionPaid)} />
        <StatTile label="Parts / costs" value={formatTaka(summary.costsTotal ?? 0)} hint="Spent on the work, not income" />
        <StatTile
          label="Due"
          value={summary.dueAmount > 0 ? formatTaka(summary.dueAmount) : 'None'}
          hint={summary.dueAmount > 0 ? 'Commission on cash jobs' : undefined}
          tone={summary.dueAmount > 0 ? 'danger' : 'normal'}
        />
      </div>

      <p className={sectionTitleClass}>Month by month</p>
      <ul className="divide-y divide-line rounded-[12px] border border-line bg-white">
        {[...monthly].reverse().map((row) => (
          <li key={row.month} className="flex items-center justify-between gap-[12px] px-[12px] py-[10px]">
            <span className="flex flex-col">
              <span className="text-[14px] font-semibold text-ink">{formatMonthLabel(row.month)}</span>
              <span className="text-[12px] font-medium text-muted">
                {formatNumber(row.orders)} jobs · commission {formatTaka(row.commission)}
                {(row.costs ?? 0) > 0 && <> · parts {formatTaka(row.costs ?? 0)}</>}
              </span>
            </span>
            <span className={`text-[15px] font-semibold ${row.net > 0 ? 'text-primary' : 'text-muted'}`}>{formatTaka(row.net)}</span>
          </li>
        ))}
      </ul>

      <p className={sectionTitleClass}>Recent transactions</p>
      {transactions.length === 0 ? (
        <p className="rounded-[12px] bg-surface p-[14px] text-[13px] font-medium text-muted">No job is finished yet. The first finished job shows here.</p>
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
                  <span className="rounded-full bg-surface px-[8px] py-[1px] text-[11px] font-semibold text-ink">{row.paymentMode === 'CASH' ? 'Cash' : 'Online'}</span>
                </span>
              </div>
              <p className="mt-[6px] text-[12px] font-medium text-muted">
                Bill {formatTaka(row.billed)}
                {(row.costs ?? 0) > 0 && <> − parts {formatTaka(row.costs ?? 0)}</>} − commission {formatTaka(row.commission)} ({formatNumber(row.commissionRate, 2)}%)
                {row.tip > 0 && <> + tip {formatTaka(row.tip)}</>}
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
  const { data: payments = [] } = useMyDuePayments(userId);
  if (payments.length === 0) return null;
  return (
    <div className="mb-[12px] rounded-[14px] border border-line bg-white p-[16px]">
      <p className="mb-[8px] text-[13px] font-semibold uppercase tracking-[0.4px] text-muted">Payment history (dues paid)</p>
      <DuePaymentHistory payments={payments} />
    </div>
  );
}
