'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { toast } from 'sonner';
import { HugeiconsIcon } from '@hugeicons/react';
import { StarIcon } from '@hugeicons/core-free-icons';
import { PersonAvatar } from '@/components/super-app/PersonAvatar';
import { useStaffPermissions } from '@/hooks/useStaffPermissions';
import { useReviewVisibility } from '@/hooks/useReviewVisibility';
import { catalogService } from '@/services/catalog.service';
import { CatalogReview, CatalogReviewPage } from '@/types/catalog.types';
import { useT } from '@/lib/i18n';

/* Lives on its own, beside the panel that shows it, so the main service panel stays one screen's worth of code. */

const formatDate = (value: string) => new Date(value).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });

/** The five stars of one rating: filled up to the score, the rest grey. */
function Stars({ rating, size = 14 }: { rating: number; size?: number }) {
  return (
    <span className="flex shrink-0 items-center gap-[1px]" aria-label={`${rating} out of 5`}>
      {[1, 2, 3, 4, 5].map((star) => (
        <HugeiconsIcon
          key={star}
          icon={StarIcon}
          size={size}
          className={star <= rating ? 'fill-[#f5a524] text-[#f5a524]' : 'fill-line text-line'}
        />
      ))}
    </span>
  );
}

/**
 * What clients said about a main service: the score with its 5-to-1 bars, then each review as a card with the
 * writer's photo, name, date and words. Staff see a button that takes one off the page.
 */
export function ServiceReviews({ mainServiceId }: { mainServiceId: string }) {
  const t = useT();
  const { canModerateReviews } = useStaffPermissions();
  const visibility = useReviewVisibility();
  const { data: first, isLoading } = useQuery({
    queryKey: ['catalog-main-service-reviews', mainServiceId],
    queryFn: () => catalogService.getMainServiceReviews(mainServiceId, 1),
    staleTime: 60_000,
  });
  const [more, setMore] = useState<CatalogReviewPage[]>([]);
  const [isLoadingMore, setIsLoadingMore] = useState(false);

  if (isLoading) return <div className="h-[80px] animate-pulse rounded-[12px] bg-surface" />;
  if (!first || first.summary.count === 0) return <p className="text-[14px] text-muted">{t('No review yet. They appear here after the first order.')}</p>;

  const { summary } = first;
  const items = [first, ...more].flatMap((page) => page.items);
  const hasMore = items.length < summary.count;

  const loadMore = async () => {
    setIsLoadingMore(true);
    try {
      const page = await catalogService.getMainServiceReviews(mainServiceId, more.length + 2);
      setMore((previous) => [...previous, page]);
    } catch {
      toast.error(t('More reviews did not load'));
    } finally {
      setIsLoadingMore(false);
    }
  };

  const hide = (review: CatalogReview) => {
    visibility.toggle(review.id, false);
    setMore((pages) => pages.map((page) => ({ ...page, items: page.items.filter((item) => item.id !== review.id) })));
  };

  return (
    <div className="flex flex-col gap-[12px]">
      <RatingSummary average={summary.average ?? 0} count={summary.count} breakdown={summary.breakdown} />
      <ul className="flex flex-col gap-[12px]">
        {items.map((review) => (
          <li key={review.id} className="rounded-[16px] border border-line bg-white p-[14px]">
            <div className="flex items-start gap-[10px]">
              <PersonAvatar name={review.reviewerName} photoUrl={review.reviewerPicture} seed={review.id} />
              <div className="min-w-0 flex-1">
                <p className="truncate text-[15px] font-semibold leading-snug text-ink">{review.reviewerName}</p>
                <p className="mt-[2px] text-[12px] text-muted">{formatDate(review.takenOn ?? review.createdAt)}</p>
              </div>
              <Stars rating={review.rating} />
            </div>
            {review.comment && <p className="mt-[10px] text-[13px] leading-relaxed text-muted">{review.comment}</p>}
            {/* Admin: take it off the page (the partner's details panel can show it again). */}
            {canModerateReviews && (
              <button
                type="button"
                disabled={visibility.busyReviewId === review.id}
                onClick={() => hide(review)}
                className="mt-[8px] cursor-pointer text-[12px] font-semibold text-danger hover:underline disabled:opacity-50"
              >
                {t('Hide this review')}
              </button>
            )}
          </li>
        ))}
      </ul>
      {hasMore && (
        <button type="button" onClick={loadMore} disabled={isLoadingMore} className="cursor-pointer self-start text-[14px] font-semibold text-primary underline disabled:opacity-50">
          {isLoadingMore ? t('Loading...') : t('View more reviews')}
        </button>
      )}
    </div>
  );
}

/** The score card: the average and its stars on the left, how the 5-to-1 ratings fell on the right. */
function RatingSummary({ average, count, breakdown }: { average: number; count: number; breakdown: readonly number[] }) {
  const t = useT();
  const highest = Math.max(1, ...breakdown);
  return (
    <div className="flex items-center gap-[18px] rounded-[16px] border border-line bg-white p-[16px]">
      <div className="shrink-0 text-center">
        <p className="text-[32px] font-bold leading-none tracking-[-0.8px] text-ink">{average.toFixed(1)}</p>
        <div className="mt-[8px] flex justify-center">
          <Stars rating={Math.round(average)} size={13} />
        </div>
        <p className="mt-[6px] text-[12px] text-muted">{count} {t('Reviews')}</p>
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-[5px]">
        {[5, 4, 3, 2, 1].map((star) => (
          <div key={star} className="flex items-center gap-[8px] text-[12px] text-muted">
            <span className="w-[8px] shrink-0">{star}</span>
            <div className="h-[7px] flex-1 overflow-hidden rounded-full bg-surface">
              <div
                className="h-full rounded-full"
                style={{ width: `${((breakdown[star - 1] ?? 0) / highest) * 100}%`, backgroundImage: 'var(--gradient-warm)' }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
