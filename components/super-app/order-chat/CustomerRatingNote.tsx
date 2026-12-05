import { Order } from '@/types/order.types';
import { ReviewCardShell, ReviewComment, ReviewTag, StarRow } from './ReviewCardParts';

const TITLE = {
  CUSTOMER: 'সার্ভিস প্রদানকারী আপনাকে রেটিং দিয়েছেন',
  ADMIN: 'প্রোভাইডার কাস্টমারকে রেটিং দিয়েছেন',
} as const;

/*
 * The provider's (or technician's) rating of the customer, read-only. The customer sees it once published (the
 * backend leaves it out before); staff always, tagged while it is not published yet. The provider side rates
 * through CustomerRatingCard.
 */
export function CustomerRatingNote({ order, viewer }: { order: Order; viewer: keyof typeof TITLE }) {
  const given = order.customerRating;
  if (!given) return null;

  return (
    <ReviewCardShell title={TITLE[viewer]} tag={viewer === 'ADMIN' && !given.publishedAt ? <ReviewTag>প্রকাশ হয়নি</ReviewTag> : undefined}>
      <StarRow value={given.rating} />
      <ReviewComment text={given.comment} />
    </ReviewCardShell>
  );
}
