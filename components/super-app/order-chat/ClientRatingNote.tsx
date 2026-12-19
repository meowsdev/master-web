import { Order } from '@/types/order.types';
import { ReviewCardShell, ReviewComment, ReviewTag, StarRow } from './ReviewCardParts';
import { useT } from '@/lib/i18n';

const TITLE = {
  CLIENT: 'Your service provider rated you',
  ADMIN: 'The partner rated the client',
} as const;

/*
 * The partner's (or specialist's) rating of the client, read-only. The client sees it once published (the
 * backend leaves it out before); staff always, tagged while it is not published yet. The partner side rates
 * through ClientRatingCard.
 */
export function ClientRatingNote({ order, viewer }: { order: Order; viewer: keyof typeof TITLE }) {
  const t = useT();
  const given = order.clientRating;
  if (!given) return null;

  return (
    <ReviewCardShell title={TITLE[viewer]} tag={viewer === 'ADMIN' && !given.publishedAt ? <ReviewTag>{t('Not published')}</ReviewTag> : undefined}>
      <StarRow value={given.rating} />
      <ReviewComment text={given.comment} />
    </ReviewCardShell>
  );
}
