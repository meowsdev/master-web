'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { formatTaka } from '@/components/modals/place-order/format-taka';
import { LoadingState } from '@/components/ui/BrandLoader';
import { counselorReportService } from '@/services/counselor-report.service';
import { CounselorOrderState, CounselorReport } from '@/types/counselor-report.types';
import { ChipRow } from '../../ChipRow';
import { StatTile } from '../../partner/earnings/StatTile';
<<<<<<< Updated upstream
import { bnDate, bnMonth, bnNumber } from '../../partner/earnings/earnings-format';
=======
import { formatLongDate, formatMonthLabel, formatNumber } from '../../partner/earnings/earnings-format';
>>>>>>> Stashed changes

const ALL_TIME = 'ALL';

const STATE_LABEL: Record<CounselorOrderState, { text: string; className: string }> = {
  COMPLETED: { text: 'Complete', className: 'text-primary' },
  RUNNING: { text: 'Running', className: 'text-ink' },
  PENDING: { text: 'Pending', className: 'text-[#b7791f]' },
  HOLD: { text: 'Hold', className: 'text-[#b7791f]' },
  UNSERVED: { text: 'Unserved', className: 'text-[#b7791f]' },
  CANCELLED: { text: 'Cancel', className: 'text-[#d64545]' },
};

/*
 * A counselor's "Income and expenses" (owner, 2026-12-08), the same for the counselor (rail icon above their profile)
 * and for an admin (Staff → the counselor). Their income is the platform's commission their orders brought, after the
 * partner's parts / costs; then their orders by state, what they held / cancelled / completed themselves, the
 * clients' reviews on their orders, and each order with how its amount came.
 * viewerId keys the cache to the signed-in person; counselorId is set when an admin looks at someone else.
 */
export function CounselorReportView({ viewerId, counselorId }: { viewerId: string; counselorId?: string }) {
  const [period, setPeriod] = useState<string>(ALL_TIME);
  const month = period === ALL_TIME ? undefined : period;
  const { data, isLoading, isError } = useQuery({
    queryKey: ['counselor-report', viewerId, counselorId ?? 'me', period],
    queryFn: () => (counselorId ? counselorReportService.forCounselor(counselorId, month) : counselorReportService.mine(month)),
    refetchInterval: 60_000,
  });
  // The months come with the report; until it loads, only "All time".
  const [months, setMonths] = useState<string[]>([]);
  if (data && months.length === 0 && data.months.length > 0) setMonths(data.months);

  const chips = [{ id: ALL_TIME, label: 'All time' }, ...months.map((key) => ({ id: key, label: formatMonthLabel(key) }))];

  return (
    <div className="pb-[24px]">
      <ChipRow chips={chips} activeId={period} onSelect={setPeriod} label="Period" rowClassName="pb-[12px]" />
      {isLoading && <LoadingState label="Loading the figures" />}
      {isError && <p className="p-[16px] text-center text-[14px] font-medium text-[#d64545]">The figures could not be loaded.</p>}
      {data && <ReportBody report={data} />}
    </div>
  );
}

function ReportBody({ report }: { report: CounselorReport }) {
  const { summary, orderStates, actions, reviews } = report;
  return (
    <>
      <div className="rounded-[14px] bg-secondary p-[16px]">
        <p className="text-[13px] font-semibold text-ink">Total income (the platform commission)</p>
        <p className="mt-[2px] text-[28px] font-semibold tracking-[-0.6px] text-ink">{formatTaka(summary.income)}</p>
        <p className="mt-[4px] text-[12px] font-medium text-ink">
<<<<<<< Updated upstream
          {bnNumber(summary.totalOrders)}টি অর্ডার থেকে · পার্টনারের পার্টস খরচ বাদে · টাকা পাওয়া অর্ডারই শুধু
=======
          From {formatNumber(summary.totalOrders)} orders · after the partner&apos;s parts costs · only orders that were paid
>>>>>>> Stashed changes
        </p>
      </div>

      <div className="mt-[12px] grid grid-cols-2 gap-[8px]">
<<<<<<< Updated upstream
        <StatTile label="আসন্ন আয়" value={formatTaka(summary.expectedIncome)} hint={`${bnNumber(orderStates.RUNNING)}টি চলমান অর্ডার`} />
        <StatTile label="মোট বিল" value={formatTaka(summary.billed)} hint="টাকা পাওয়া অর্ডারের" />
        <StatTile label="পার্টনারের পার্টস / খরচ" value={formatTaka(summary.costs)} hint="কমিশন এর পরে ধরা হয়" />
        <StatTile label="মোট অর্ডার" value={bnNumber(summary.totalOrders)} />
=======
        <StatTile label="Expected income" value={formatTaka(summary.expectedIncome)} hint={`${formatNumber(orderStates.RUNNING)} running orders`} />
        <StatTile label="Total billed" value={formatTaka(summary.billed)} hint="On orders that were paid" />
        <StatTile label="Partner parts / costs" value={formatTaka(summary.costs)} hint="The commission is taken after this" />
        <StatTile label="Total orders" value={formatNumber(summary.totalOrders)} />
>>>>>>> Stashed changes
      </div>

      <Section title="Order status">
        <div className="grid grid-cols-3 gap-[8px]">
          {(['COMPLETED', 'RUNNING', 'PENDING', 'HOLD', 'UNSERVED', 'CANCELLED'] as const).map((state) => (
            <Count key={state} label={STATE_LABEL[state].text} value={orderStates[state]} className={STATE_LABEL[state].className} />
          ))}
        </div>
      </Section>

      <Section title="What you did yourself">
        <div className="grid grid-cols-3 gap-[8px]">
          <Count label="Put on hold" value={actions.held} className="text-[#b7791f]" />
          <Count label="Cancelled" value={actions.cancelled} className="text-[#d64545]" />
          <Count label="Completed" value={actions.completed} className="text-primary" />
        </div>
      </Section>

      {/* The reviews are the partner's / service's, shown here for the counselor's orders. */}
<<<<<<< Updated upstream
      <Section title="রিভিউ" hint={reviews.average !== null ? `গড় ${bnNumber(reviews.average, 2)}★` : 'এখনো কোনো রিভিউ প্রকাশ হয়নি'}>
=======
      <Section title="Reviews" hint={reviews.average !== null ? `${formatNumber(reviews.average, 2)}★ on average` : 'No review has been published yet'}>
>>>>>>> Stashed changes
        <div className="grid grid-cols-4 gap-[8px]">
          <Count label="Positive (4★+)" value={reviews.positive} className="text-primary" />
          <Count label="Middling (3★)" value={reviews.neutral} className="text-ink" />
          <Count label="Negative (2★-)" value={reviews.negative} className="text-[#d64545]" />
          <Count label="No review" value={reviews.none} className="text-muted" />
        </div>
      </Section>

      <Section title="Order by order">
        {report.orders.length === 0 ? (
          <p className="py-[12px] text-center text-[13px] font-medium text-muted">There is no order in this period.</p>
        ) : (
          <ul className="divide-y divide-line rounded-[12px] border border-line bg-white">
            {report.orders.map((order) => (
              <OrderLine key={order.orderId} order={order} />
            ))}
          </ul>
        )}
      </Section>
    </>
  );
}

function OrderLine({ order }: { order: CounselorReport['orders'][number] }) {
  const state = STATE_LABEL[order.state];
  const base = Math.max(0, order.billed - order.costs);
  return (
    <li className="flex flex-col gap-[4px] px-[12px] py-[10px]">
      <div className="flex items-center justify-between gap-[8px]">
        <span className="min-w-0 truncate text-[14px] font-semibold text-ink">
          #{order.referenceCode} · {order.serviceName}
        </span>
        <span className={`shrink-0 text-[12px] font-semibold ${state.className}`}>{state.text}</span>
      </div>
      <div className="flex items-center justify-between gap-[8px] text-[12px] font-medium text-muted">
        <span className="min-w-0 truncate">
<<<<<<< Updated upstream
          {order.clientName ?? 'ক্লায়েন্ট'} · {bnDate(order.createdAt)}
          {order.reviewStars !== null && <> · {bnNumber(order.reviewStars)}★</>}
=======
          {order.clientName ?? 'Client'} · {formatLongDate(order.createdAt)}
          {order.reviewStars !== null && <> · {formatNumber(order.reviewStars)}★</>}
>>>>>>> Stashed changes
        </span>
        <span className={`shrink-0 text-[14px] font-semibold ${order.earned > 0 ? 'text-primary' : 'text-muted'}`}>
          {order.earned > 0 ? formatTaka(order.earned) : order.expected > 0 ? `${formatTaka(order.expected)} expected` : formatTaka(0)}
        </span>
      </div>
      {/* How the amount came: bill − the partner's parts, then the order's commission percent. */}
      {(order.earned > 0 || order.expected > 0) && (
        <p className="text-[12px] font-medium text-muted">
          Bill {formatTaka(order.billed)}
          {order.costs > 0 && <> − parts {formatTaka(order.costs)} = {formatTaka(base)}</>} × {formatNumber(order.commissionRate, 2)}% = commission{' '}
          {formatTaka(order.earned > 0 ? order.earned : order.expected)}
        </p>
      )}
    </li>
  );
}

function Section({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <section className="mt-[20px]">
      <div className="mb-[8px] flex items-baseline justify-between gap-[8px]">
        <h3 className="text-[14px] font-semibold text-ink">{title}</h3>
        {hint && <span className="text-[12px] font-medium text-muted">{hint}</span>}
      </div>
      {children}
    </section>
  );
}

function Count({ label, value, className }: { label: string; value: number; className: string }) {
  return (
    <div className="flex flex-col items-center gap-[2px] rounded-[12px] border border-line bg-white px-[6px] py-[10px] text-center">
      <span className={`text-[18px] font-semibold ${className}`}>{formatNumber(value)}</span>
      <span className="text-[11px] font-medium leading-tight text-muted">{label}</span>
    </div>
  );
}
