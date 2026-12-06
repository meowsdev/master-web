'use client';

import { useQuery } from '@tanstack/react-query';
import { formatDhakaTime, formatDuration } from '@/lib/duration';
import { orderTimingService } from '@/services/order-timing.service';
import { Fact, Section } from './MemberParts';

import { LoadingState } from '@/components/ui/BrandLoader';
const percent = (part: number, whole: number) => (whole > 0 ? `${Math.round((100 * part) / whole)}% (${part}/${whole})` : 'এখনো নেই');

/** Score colour: the watch line is 80 (backend WATCH_SCORE_BELOW). */
const scoreClass = (score: number | null) => (score === null ? 'text-muted' : score < 80 ? 'text-[#d64545]' : 'text-primary');

/*
 * Admins and managers, on a provider's profile: how often they arrived and finished on time in the last 60 days,
 * confirmed "did not come" reports, how often they asked for more time, and their recent late orders. The same
 * score drives the "সময়মতো কাজ" factor of the dispatch ranking; what else to do (warn, fewer orders, suspend) is
 * the admin's call. Hidden for staff who may not see it.
 */
export function ProviderPunctualitySection({ adminId, providerUserId }: { adminId: string; providerUserId: string }) {
  const { data: report, isError } = useQuery({
    queryKey: ['provider-punctuality', adminId, providerUserId],
    queryFn: () => orderTimingService.providerReport(providerUserId),
    retry: false,
    staleTime: 60_000,
  });
  if (isError) return null;

  return (
    <Section title={`সময়মতো কাজ · গত ${report?.windowDays ?? 60} দিন`}>
      {!report ? (
        <LoadingState />
      ) : (
        <>
          <Fact label="Punctuality score">
            <span className={scoreClass(report.score)}>{report.score === null ? 'এখনো নেই' : `${report.score}/100`}</span>
          </Fact>
          <Fact label="সময়মতো পৌঁছানো">{percent(report.onTimeArrivals, report.arrivalsCounted)}</Fact>
          <Fact label="সময়মতো কাজ শেষ">{percent(report.onTimeFinishes, report.finishesCounted)}</Fact>
          {report.avgLateMin > 0 && <Fact label="গড় দেরি">{formatDuration(report.avgLateMin)}</Fact>}
          <Fact label="সময় বাড়িয়ে নিয়েছেন">{report.extensions} বার</Fact>
          {report.confirmedNoShows > 0 && (
            <Fact label="আসেননি (নিশ্চিত)">
              <span className="text-[#d64545]">{report.confirmedNoShows} বার</span>
            </Fact>
          )}

          {report.lateOrders.length > 0 && (
            <ul className="mt-[10px] flex flex-col gap-[6px]">
              {report.lateOrders.map((order) => (
                <li key={order.orderId} className="rounded-[10px] bg-surface px-[10px] py-[8px] text-[13px]">
                  <div className="flex items-center justify-between gap-[8px]">
                    <span className="font-semibold text-ink">#{order.referenceCode}</span>
                    <span className="text-[12px] font-medium text-muted">{formatDhakaTime(order.slotStart)}</span>
                  </div>
                  <p className="mt-[2px] font-medium text-[#d64545]">
                    {[
                      order.arrivalLateMin > 0 && `আসতে ${formatDuration(order.arrivalLateMin)} লেট`,
                      order.workLateMin > 0 && `কাজে ${formatDuration(order.workLateMin)} লেট`,
                      order.arrivalDisputedAt &&
                        (order.arrivalDisputeConfirmed === true ? 'আসেননি (নিশ্চিত)' : order.arrivalDisputeConfirmed === false ? 'আপত্তি: এসেছিলেন' : 'কাস্টমার বলেছেন আসেননি'),
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </Section>
  );
}
