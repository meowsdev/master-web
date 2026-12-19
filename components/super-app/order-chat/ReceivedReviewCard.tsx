'use client';

import { Order } from '@/types/order.types';
import { ReviewCardShell, ReviewComment, ReviewTag, StarRow } from './ReviewCardParts';
import { useT } from '@/lib/i18n';

const TITLE = {
  PARTNER: 'The client’s review',
  ADMIN: 'The client reviewed the partner',
} as const;

/*
 * The client's review of the order, read-only: for the partner / specialist (only once published; the backend
 * leaves it out before) and for staff (always, tagged while it is not published yet). Nothing here can be changed,
 * so it has no inputs and no button.
 */
export function ReceivedReviewCard({ order, viewer }: { order: Order; viewer: keyof typeof TITLE }) {
  const t = useT();
  const review = order.partnerReview;
  if (!review) return null;
  return (
    <ReviewCardShell title={TITLE[viewer]} tag={viewer === 'ADMIN' && !review.publishedAt ? <ReviewTag>{t('Not published')}</ReviewTag> : undefined}>
      <StarRow value={review.clientRating} />
      <ReviewComment text={review.reviewComment} />
    </ReviewCardShell>
  );
}
