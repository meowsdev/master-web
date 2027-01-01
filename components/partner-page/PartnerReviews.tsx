'use client';

import { PersonAvatar } from '@/components/super-app/PersonAvatar';
import { useLocalizedName } from '@/lib/i18n';
import type { PartnerPageReview } from '@/services/partner-page.service';
import { PartnerStars } from './PartnerStars';

const dated = (iso: string) => new Date(iso).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });

/**
 * What clients said -- each one with a face, a name, the stars, the work it was given on and the day
 * (owner, 2027-01-01), the same card the app's other review lists use. A review with none of that reads
 * like something we wrote ourselves.
 *
 * The name is the client's first name alone, as the backend sends it (`reviewerName`): enough to see a
 * real person wrote this, never their full name.
 */
export function PartnerReviews({ reviews, total }: { reviews: PartnerPageReview[]; total: number }) {
  const l = useLocalizedName();
  if (reviews.length === 0) return null;

  return (
    <section className="mx-auto mt-[24px] w-full max-w-[560px]">
      <h2 className="text-[13px] font-semibold uppercase tracking-[0.5px] text-muted">
        {total === 1 ? 'What one client said' : `What ${total} clients said`}
      </h2>
      <ul className="mt-[10px] flex flex-col gap-[8px]">
        {reviews.map((review) => (
          <li key={review.id} className="rounded-[12px] border border-line bg-white p-[12px]">
            <div className="flex items-start gap-[10px]">
              <PersonAvatar
                name={review.reviewerName}
                photoUrl={review.reviewerPicture}
                seed={review.id}
                sizeClass="size-[40px]"
                textClass="text-[15px]"
              />
              <div className="min-w-0 flex-1">
                <p className="truncate text-[14px] font-semibold leading-snug text-ink">{review.reviewerName}</p>
                <p className="mt-[2px] truncate text-[12px] text-muted">
                  {[review.serviceName && l(review.serviceName, review.serviceNameBn), review.at && dated(review.at)]
                    .filter(Boolean)
                    .join('  \u00b7  ')}
                </p>
              </div>
              <PartnerStars rating={review.rating} label={`${review.rating} out of 5`} />
            </div>
            {review.comment && (
              <p className="mt-[8px] text-[13px] font-normal leading-relaxed text-muted">{review.comment}</p>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
