'use client';

import { useQuery } from '@tanstack/react-query';
import { formatDuration } from '@/lib/duration';
import { orderTimingService } from '@/services/order-timing.service';
import { useOrderPanelStore } from '@/store/useOrderPanelStore';

import { LoadingState } from '@/components/ui/BrandLoader';
/*
 * "নজর দরকার": providers often late in the last 30 days (more than 3 late orders, or a punctuality score under 80),
 * worst first. The ranking already gives them fewer orders when its "সময়মতো কাজ" factor counts; anything more (a
 * warning, fewer orders, suspending) is the admin's call, from the provider's profile. Hidden for staff who may not see it.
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
      <p className="text-[13px] font-semibold uppercase tracking-[0.4px] text-muted">নজর দরকার: বারবার লেট</p>
      <p className="mb-[10px] mt-[4px] text-[12px] font-medium text-muted">গত ৩০ দিনে ৩টির বেশি লেট অর্ডার, বা সময়মতো কাজের স্কোর ৮০-র নিচে। নাম চাপলে প্রোভাইডারের প্রোফাইল খুলবে।</p>
      {!rows ? (
        <LoadingState />
      ) : rows.length === 0 ? (
        <p className="rounded-[10px] bg-secondary/50 px-[12px] py-[10px] text-[13px] font-medium text-ink">এখন কেউ নেই। সবাই মোটামুটি সময়মতো কাজ করছেন।</p>
      ) : (
        <ul className="flex flex-col gap-[8px]">
          {rows.map((row) => (
            <li key={row.providerId}>
              <button
                type="button"
                disabled={!row.userId}
                onClick={() => row.userId && openPanel(row.userId, 'adminMember')}
                className="w-full cursor-pointer rounded-[10px] border border-line bg-white px-[12px] py-[10px] text-left hover:bg-surface disabled:cursor-default"
              >
                <div className="flex items-center justify-between gap-[8px]">
                  <span className="truncate text-[14px] font-semibold text-ink">{row.name ?? 'Provider'}</span>
                  <span className={`shrink-0 text-[13px] font-semibold ${row.score !== null && row.score < 80 ? 'text-[#d64545]' : 'text-ink'}`}>
                    {row.score === null ? '–' : `${row.score}/100`}
                  </span>
                </div>
                <p className="mt-[2px] text-[12px] font-medium text-muted">
                  {row.lateOrders}টি লেট অর্ডার
                  {row.avgLateMin > 0 && ` · গড় দেরি ${formatDuration(row.avgLateMin)}`}
                  {row.confirmedNoShows > 0 && <span className="text-[#d64545]"> · {row.confirmedNoShows} বার আসেননি</span>}
                  {row.extensions > 0 && ` · ${row.extensions} বার সময় বাড়িয়েছেন`}
                </p>
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
