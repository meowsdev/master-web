'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { formatTaka } from '@/components/modals/place-order/format-taka';
import { LoadingState } from '@/components/ui/BrandLoader';
import { counselorReportService } from '@/services/counselor-report.service';
import { CounselorOrderState, CounselorReport } from '@/types/counselor-report.types';
import { ChipRow } from '../../ChipRow';
import { StatTile } from '../../provider/earnings/StatTile';
import { bnDate, bnMonth, bnNumber } from '../../provider/earnings/earnings-format';

const ALL_TIME = 'ALL';

const STATE_LABEL: Record<CounselorOrderState, { text: string; className: string }> = {
  COMPLETED: { text: 'Complete', className: 'text-primary' },
  RUNNING: { text: 'চলমান', className: 'text-ink' },
  PENDING: { text: 'Pending', className: 'text-[#b7791f]' },
  HOLD: { text: 'Hold', className: 'text-[#b7791f]' },
  UNSERVED: { text: 'Unserved', className: 'text-[#b7791f]' },
  CANCELLED: { text: 'Cancel', className: 'text-[#d64545]' },
};

/*
 * A counselor's "আয়-ব্যয়ের হিসাব" (owner, 2026-12-08), the same for the counselor (rail icon above their profile)
 * and for an admin (Staff → the counselor). Their income is the platform's commission their orders brought, after the
 * provider's parts / costs; then their orders by state, what they held / cancelled / completed themselves, the
 * customers' reviews on their orders, and each order with how its amount came.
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
  // The months come with the report; until it loads, only "সব সময়".
  const [months, setMonths] = useState<string[]>([]);
  if (data && months.length === 0 && data.months.length > 0) setMonths(data.months);

  const chips = [{ id: ALL_TIME, label: 'সব সময়' }, ...months.map((key) => ({ id: key, label: bnMonth(key) }))];

  return (
    <div className="pb-[24px]">
      <ChipRow chips={chips} activeId={period} onSelect={setPeriod} label="সময়" rowClassName="pb-[12px]" />
      {isLoading && <LoadingState label="হিসাব লোড হচ্ছে" />}
      {isError && <p className="p-[16px] text-center text-[14px] font-medium text-[#d64545]">হিসাব লোড করা যায়নি।</p>}
      {data && <ReportBody report={data} />}
    </div>
  );
}

function ReportBody({ report }: { report: CounselorReport }) {
  const { summary, orderStates, actions, reviews } = report;
  return (
    <>
      <div className="rounded-[14px] bg-secondary p-[16px]">
        <p className="text-[13px] font-semibold text-ink">মোট আয় (প্ল্যাটফর্মের কমিশন)</p>
        <p className="mt-[2px] text-[28px] font-semibold tracking-[-0.6px] text-ink">{formatTaka(summary.income)}</p>
        <p className="mt-[4px] text-[12px] font-medium text-ink">
          {bnNumber(summary.totalOrders)}টি অর্ডার থেকে · প্রোভাইডারের পার্টস খরচ বাদে · টাকা পাওয়া অর্ডারই শুধু
        </p>
      </div>

      <div className="mt-[12px] grid grid-cols-2 gap-[8px]">
        <StatTile label="আসন্ন আয়" value={formatTaka(summary.expectedIncome)} hint={`${bnNumber(orderStates.RUNNING)}টি চলমান অর্ডার`} />
        <StatTile label="মোট বিল" value={formatTaka(summary.billed)} hint="টাকা পাওয়া অর্ডারের" />
        <StatTile label="প্রোভাইডারের পার্টস / খরচ" value={formatTaka(summary.costs)} hint="কমিশন এর পরে ধরা হয়" />
        <StatTile label="মোট অর্ডার" value={bnNumber(summary.totalOrders)} />
      </div>

      <Section title="অর্ডারের অবস্থা">
        <div className="grid grid-cols-3 gap-[8px]">
          {(['COMPLETED', 'RUNNING', 'PENDING', 'HOLD', 'UNSERVED', 'CANCELLED'] as const).map((state) => (
            <Count key={state} label={STATE_LABEL[state].text} value={orderStates[state]} className={STATE_LABEL[state].className} />
          ))}
        </div>
      </Section>

      <Section title="নিজে যা করেছেন">
        <div className="grid grid-cols-3 gap-[8px]">
          <Count label="Hold করেছেন" value={actions.held} className="text-[#b7791f]" />
          <Count label="Cancel করেছেন" value={actions.cancelled} className="text-[#d64545]" />
          <Count label="Complete করেছেন" value={actions.completed} className="text-primary" />
        </div>
      </Section>

      {/* The reviews are the provider's / service's, shown here for the counselor's orders. */}
      <Section title="রিভিউ" hint={reviews.average !== null ? `গড় ${bnNumber(reviews.average, 2)}★` : 'এখনো কোনো রিভিউ প্রকাশ হয়নি'}>
        <div className="grid grid-cols-4 gap-[8px]">
          <Count label="পজিটিভ (৪★+)" value={reviews.positive} className="text-primary" />
          <Count label="মাঝারি (৩★)" value={reviews.neutral} className="text-ink" />
          <Count label="নেগেটিভ (২★-)" value={reviews.negative} className="text-[#d64545]" />
          <Count label="রিভিউ নেই" value={reviews.none} className="text-muted" />
        </div>
      </Section>

      <Section title="অর্ডার অনুযায়ী হিসাব">
        {report.orders.length === 0 ? (
          <p className="py-[12px] text-center text-[13px] font-medium text-muted">এই সময়ে কোনো অর্ডার নেই।</p>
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
          {order.customerName ?? 'কাস্টমার'} · {bnDate(order.createdAt)}
          {order.reviewStars !== null && <> · {bnNumber(order.reviewStars)}★</>}
        </span>
        <span className={`shrink-0 text-[14px] font-semibold ${order.earned > 0 ? 'text-primary' : 'text-muted'}`}>
          {order.earned > 0 ? formatTaka(order.earned) : order.expected > 0 ? `আসন্ন ${formatTaka(order.expected)}` : formatTaka(0)}
        </span>
      </div>
      {/* How the amount came: bill − the provider's parts, then the order's commission percent. */}
      {(order.earned > 0 || order.expected > 0) && (
        <p className="text-[12px] font-medium text-muted">
          বিল {formatTaka(order.billed)}
          {order.costs > 0 && <> − পার্টস {formatTaka(order.costs)} = {formatTaka(base)}</>} × {bnNumber(order.commissionRate, 2)}% = কমিশন{' '}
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
      <span className={`text-[18px] font-semibold ${className}`}>{bnNumber(value)}</span>
      <span className="text-[11px] font-medium leading-tight text-muted">{label}</span>
    </div>
  );
}
