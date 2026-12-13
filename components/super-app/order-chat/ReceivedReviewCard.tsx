'use client';

import { Order } from '@/types/order.types';
import { ReviewCardShell, ReviewComment, ReviewTag, StarRow } from './ReviewCardParts';

const TITLE = {
<<<<<<< Updated upstream
  PARTNER: 'ক্লায়েন্টের রিভিউ',
  ADMIN: 'ক্লায়েন্ট পার্টনারকে রিভিউ দিয়েছেন',
=======
  PARTNER: 'The client’s review',
  ADMIN: 'The client reviewed the partner',
>>>>>>> Stashed changes
} as const;

/*
 * The client's review of the order, read-only: for the partner / specialist (only once published; the backend
 * leaves it out before) and for staff (always, tagged while it is not published yet). Nothing here can be changed,
 * so it has no inputs and no button.
 */
export function ReceivedReviewCard({ order, viewer }: { order: Order; viewer: keyof typeof TITLE }) {
  const review = order.partnerReview;
  if (!review) return null;
  return (
<<<<<<< Updated upstream
    <ReviewCardShell title={TITLE[viewer]} tag={viewer === 'ADMIN' && !review.publishedAt ? <ReviewTag>প্রকাশ হয়নি</ReviewTag> : undefined}>
=======
    <ReviewCardShell title={TITLE[viewer]} tag={viewer === 'ADMIN' && !review.publishedAt ? <ReviewTag>Not published</ReviewTag> : undefined}>
>>>>>>> Stashed changes
      <StarRow value={review.clientRating} />
      <ReviewComment text={review.reviewComment} />
    </ReviewCardShell>
  );
}
