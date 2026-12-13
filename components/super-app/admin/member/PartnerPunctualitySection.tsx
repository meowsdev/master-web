'use client';

import { useQuery } from '@tanstack/react-query';
import { formatDhakaTime, formatDuration } from '@/lib/duration';
import { orderTimingService } from '@/services/order-timing.service';
import { Fact, Section } from './MemberParts';

import { LoadingState } from '@/components/ui/BrandLoader';
const percent = (part: number, whole: number) => (whole > 0 ? `${Math.round((100 * part) / whole)}% (${part}/${whole})` : 'none yet');

/** Score colour: the watch line is 80 (backend WATCH_SCORE_BELOW). */
const scoreClass = (score: number | null) => (score === null ? 'text-muted' : score < 80 ? 'text-[#d64545]' : 'text-primary');

/*
 * Admins and managers, on a partner's profile: how often they arrived and finished on time in the last 60 days,
 * confirmed "did not come" reports, how often they asked for more time, and their recent late orders. The same
 * score drives the "Punctuality" factor of the dispatch ranking; what else to do (warn, fewer orders, suspend) is
 * the admin's call. Hidden for staff who may not see it.
 */
export function PartnerPunctualitySection({ adminId, partnerUserId }: { adminId: string; partnerUserId: string }) {
  const { data: report, isError } = useQuery({
    queryKey: ['partner-punctuality', adminId, partnerUserId],
    queryFn: () => orderTimingService.partnerReport(partnerUserId),
    retry: false,
    staleTime: 60_000,
  });
  if (isError) return null;

  return (
    <Section title={`Punctuality · last ${report?.windowDays ?? 60} days`}>
      {!report ? (
        <LoadingState />
      ) : (
        <>
          <Fact label="Punctuality score">
            <span className={scoreClass(report.score)}>{report.score === null ? 'none yet' : `${report.score}/100`}</span>
          </Fact>
          <Fact label="Arrived on time">{percent(report.onTimeArrivals, report.arrivalsCounted)}</Fact>
          <Fact label="Finished on time">{percent(report.onTimeFinishes, report.finishesCounted)}</Fact>
          {report.avgLateMin > 0 && <Fact label="Late on average">{formatDuration(report.avgLateMin)}</Fact>}
          <Fact label="Took an extension">{report.extensions} times</Fact>
          {report.confirmedNoShows > 0 && (
            <Fact label="Did not turn up (confirmed)">
              <span className="text-[#d64545]">{report.confirmedNoShows} times</span>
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
                      order.arrivalLateMin > 0 && `${formatDuration(order.arrivalLateMin)} late arriving`,
                      order.workLateMin > 0 && `${formatDuration(order.workLateMin)} late finishing`,
                      order.arrivalDisputedAt &&
<<<<<<< Updated upstream
                        (order.arrivalDisputeConfirmed === true ? 'আসেননি (নিশ্চিত)' : order.arrivalDisputeConfirmed === false ? 'আপত্তি: এসেছিলেন' : 'ক্লায়েন্ট বলেছেন আসেননি'),
=======
                        (order.arrivalDisputeConfirmed === true ? 'Did not turn up (confirmed)' : order.arrivalDisputeConfirmed === false ? 'Objection: they did come' : 'The client says they did not come'),
>>>>>>> Stashed changes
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
