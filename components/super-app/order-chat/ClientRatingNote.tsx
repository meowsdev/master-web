import { Order } from '@/types/order.types';
import { ReviewCardShell, ReviewComment, ReviewTag, StarRow } from './ReviewCardParts';

const TITLE = {
<<<<<<< Updated upstream
  CLIENT: 'সার্ভিস প্রদানকারী আপনাকে রেটিং দিয়েছেন',
  ADMIN: 'পার্টনার ক্লায়েন্টকে রেটিং দিয়েছেন',
=======
  CLIENT: 'Your service provider rated you',
  ADMIN: 'The partner rated the client',
>>>>>>> Stashed changes
} as const;

/*
 * The partner's (or specialist's) rating of the client, read-only. The client sees it once published (the
 * backend leaves it out before); staff always, tagged while it is not published yet. The partner side rates
 * through ClientRatingCard.
 */
export function ClientRatingNote({ order, viewer }: { order: Order; viewer: keyof typeof TITLE }) {
  const given = order.clientRating;
  if (!given) return null;

  return (
<<<<<<< Updated upstream
    <ReviewCardShell title={TITLE[viewer]} tag={viewer === 'ADMIN' && !given.publishedAt ? <ReviewTag>প্রকাশ হয়নি</ReviewTag> : undefined}>
=======
    <ReviewCardShell title={TITLE[viewer]} tag={viewer === 'ADMIN' && !given.publishedAt ? <ReviewTag>Not published</ReviewTag> : undefined}>
>>>>>>> Stashed changes
      <StarRow value={given.rating} />
      <ReviewComment text={given.comment} />
    </ReviewCardShell>
  );
}
