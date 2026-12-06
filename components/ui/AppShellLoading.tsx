import { BrandLoader } from './BrandLoader';
import { Skeleton } from './Skeleton';

/*
 * The app's frame while the page itself starts (app/loading.tsx and app/page.tsx before it mounts): the rail, the
 * sidebar list and the middle canvas appear at once, in their real sizes, each waiting on its own; never one
 * full-screen spinner. Once the page is up, every area loads by itself (its own Skeleton / LoadingState).
 */
export function AppShellLoading() {
  return (
    <div role="status" aria-label="Loading" className="flex h-dvh w-screen flex-col overflow-hidden bg-surface md:flex-row">
      {/* Rail: the logo place and three icons (a bottom bar on phones). */}
      <div className="order-last flex h-[60px] w-full shrink-0 items-center justify-around border-t border-line px-[12px] md:order-none md:h-full md:w-[64px] md:flex-col md:justify-start md:gap-[18px] md:border-t-0 md:px-[8px] md:pt-[14px]">
        <Skeleton className="hidden size-[36px] rounded-full md:block" />
        {Array.from({ length: 3 }, (_, index) => (
          <Skeleton key={index} className="size-[36px] rounded-full" />
        ))}
      </div>

      {/* Sidebar: header, search, chips and list rows, the way the list will look. */}
      <div className="flex min-h-0 flex-1 flex-col border-r border-line bg-white md:w-[380px] md:flex-none lg:w-[420px]">
        <div className="flex h-[56px] shrink-0 items-center gap-[10px] border-b border-line px-[16px]">
          <Skeleton className="size-[36px] rounded-full" />
          <Skeleton className="h-[14px] w-[120px] rounded-[4px]" />
        </div>
        <div className="flex flex-col gap-[12px] px-[16px] pt-[12px]">
          <Skeleton className="h-[40px] w-full rounded-full" />
          <div className="flex gap-[8px]">
            {[52, 44, 60, 48].map((width, index) => (
              <Skeleton key={index} className="h-[32px] rounded-full" style={{ width }} />
            ))}
          </div>
        </div>
        <ListRowsSkeleton />
      </div>

      {/* Canvas: the brand loader in the middle (wider screens; phones show the list first). */}
      <div className="hidden min-w-0 flex-1 items-center justify-center md:flex">
        <BrandLoader size={64} />
      </div>
    </div>
  );
}

/** Rows of a sidebar list while it loads: a round picture and two lines, like a chat or service row. */
export function ListRowsSkeleton({ rows = 6 }: { rows?: number }) {
  return (
    <div className="flex flex-col gap-[4px] px-[16px] pt-[12px]" aria-hidden>
      {Array.from({ length: rows }, (_, index) => (
        <div key={index} className="flex items-center gap-[12px] p-[10px]">
          <Skeleton className="size-[44px] shrink-0 rounded-full" />
          <div className="flex min-w-0 flex-1 flex-col gap-[8px]">
            <Skeleton className="h-[12px] w-[55%] rounded-[4px]" />
            <Skeleton className="h-[10px] w-[80%] rounded-[4px]" />
          </div>
        </div>
      ))}
    </div>
  );
}
