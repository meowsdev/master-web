import type { PartnerPageReview } from '@/services/partner-page.service';
import { PartnerStars } from './PartnerStars';

const dated = (iso: string) => new Date(iso).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });

/**
 * What clients said. Not `components/super-app/reviews/ReviewList`: that one shows the order's code and the
 * name of whoever wrote it, and a public page says what was said, never who said it or on which order.
 */
export function PartnerReviews({ reviews, total }: { reviews: PartnerPageReview[]; total: number }) {
  if (reviews.length === 0) return null;

  return (
    <section className="mx-auto mt-[24px] w-full max-w-[560px]">
      <h2 className="text-[13px] font-semibold uppercase tracking-[0.5px] text-muted">
        {total === 1 ? 'What one client said' : `What ${total} clients said`}
      </h2>
      <ul className="mt-[10px] flex flex-col gap-[8px]">
        {reviews.map((review) => (
          <li key={review.id} className="rounded-[12px] border border-line bg-white p-[12px]">
            <div className="flex items-center justify-between gap-[8px]">
              <PartnerStars rating={review.rating} label={`${review.rating} out of 5`} />
              {review.at && <span className="shrink-0 text-[13px] font-normal text-muted">{dated(review.at)}</span>}
            </div>
            {review.comment && (
              <p className="mt-[4px] text-[13px] font-normal leading-relaxed text-muted">{review.comment}</p>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
