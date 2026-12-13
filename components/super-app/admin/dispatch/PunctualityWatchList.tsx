'use client';

import { useQuery } from '@tanstack/react-query';
import { formatDuration } from '@/lib/duration';
import { orderTimingService } from '@/services/order-timing.service';
import { useOrderPanelStore } from '@/store/useOrderPanelStore';

import { LoadingState } from '@/components/ui/BrandLoader';
/*
<<<<<<< Updated upstream
 * "নজর দরকার": partners often late in the last 30 days (more than 3 late orders, or a punctuality score under 80),
 * worst first. The ranking already gives them fewer orders when its "সময়মতো কাজ" factor counts; anything more (a
=======
 * "Needs attention": partners often late in the last 30 days (more than 3 late orders, or a punctuality score under 80),
 * worst first. The ranking already gives them fewer orders when its "Punctuality" factor counts; anything more (a
>>>>>>> Stashed changes
 * warning, fewer orders, suspending) is the admin's call, from the partner's profile. Hidden for staff who may not see it.
 */
export function PunctualityWatchList({ adminId }: { adminId: string }) {
  const openPanel = useOrderPanelStore((state) => state.open);
  const { data: rows, isError } = useQuery({
    queryKey: ['punctuality-watch-list', adminId],
    queryFn: orderTimingService.watchList,
    retry: false,
    staleTime: 60_000,
  });
  if (isError) return null;

  return (
    <section className="mt-[24px] border-t border-line pt-[16px]">
<<<<<<< Updated upstream
      <p className="text-[13px] font-semibold uppercase tracking-[0.4px] text-muted">নজর দরকার: বারবার লেট</p>
      <p className="mb-[10px] mt-[4px] text-[12px] font-medium text-muted">গত ৩০ দিনে ৩টির বেশি লেট অর্ডার, বা সময়মতো কাজের স্কোর ৮০-র নিচে। নাম চাপলে পার্টনারের প্রোফাইল খুলবে।</p>
=======
      <p className="text-[13px] font-semibold uppercase tracking-[0.4px] text-muted">Needs attention: repeatedly late</p>
      <p className="mb-[10px] mt-[4px] text-[12px] font-medium text-muted">More than 3 late orders in the last 30 days, or a punctuality score below 80. Tap a name and the partner&apos;s profile opens.</p>
>>>>>>> Stashed changes
      {!rows ? (
        <LoadingState />
      ) : rows.length === 0 ? (
        <p className="rounded-[10px] bg-secondary/50 px-[12px] py-[10px] text-[13px] font-medium text-ink">Nobody right now. Everyone is working more or less on time.</p>
      ) : (
        <ul className="flex flex-col gap-[8px]">
          {rows.map((row) => (
            <li key={row.partnerId}>
              <button
                type="button"
                disabled={!row.userId}
                onClick={() => row.userId && openPanel(row.userId, 'adminMember')}
                className="w-full cursor-pointer rounded-[10px] border border-line bg-white px-[12px] py-[10px] text-left hover:bg-surface disabled:cursor-default"
              >
                <div className="flex items-center justify-between gap-[8px]">
                  <span className="truncate text-[14px] font-semibold text-ink">{row.name ?? 'Partner'}</span>
                  <span className={`shrink-0 text-[13px] font-semibold ${row.score !== null && row.score < 80 ? 'text-[#d64545]' : 'text-ink'}`}>
                    {row.score === null ? '–' : `${row.score}/100`}
                  </span>
                </div>
                <p className="mt-[2px] text-[12px] font-medium text-muted">
                  {row.lateOrders} late orders
                  {row.avgLateMin > 0 && ` · ${formatDuration(row.avgLateMin)} late on average`}
                  {row.confirmedNoShows > 0 && <span className="text-[#d64545]"> · did not turn up {row.confirmedNoShows} times</span>}
                  {row.extensions > 0 && ` · extended the time ${row.extensions} times`}
                </p>
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
