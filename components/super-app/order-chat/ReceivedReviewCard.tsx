'use client';

import { Order } from '@/types/order.types';
import { ReviewCardShell, ReviewComment, ReviewTag, StarRow } from './ReviewCardParts';

const TITLE = {
  PROVIDER: 'কাস্টমারের রিভিউ',
  ADMIN: 'কাস্টমার প্রোভাইডারকে রিভিউ দিয়েছেন',
} as const;

/*
 * The customer's review of the order, read-only: for the provider / technician (only once published; the backend
 * leaves it out before) and for staff (always, tagged while it is not published yet). Nothing here can be changed,
 * so it has no inputs and no button.
 */
export function ReceivedReviewCard({ order, viewer }: { order: Order; viewer: keyof typeof TITLE }) {
  const review = order.providerReview;
  if (!review) return null;
  return (
    <ReviewCardShell title={TITLE[viewer]} tag={viewer === 'ADMIN' && !review.publishedAt ? <ReviewTag>প্রকাশ হয়নি</ReviewTag> : undefined}>
      <StarRow value={review.customerRating} />
      <ReviewComment text={review.reviewComment} />
    </ReviewCardShell>
  );
}
