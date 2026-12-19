'use client';

import { useState } from 'react';
import { translate, useT} from '@/lib/i18n';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { clientRatingService } from '@/services/client-rating.service';
import { Order, OrderStatus } from '@/types/order.types';
import { isReviewOpen, ReviewCardShell, ReviewComment, ReviewCommentInput, ReviewSubmitButton, ReviewWindowNote, StarRow } from '../order-chat/ReviewCardParts';

/*
 * After a completed order the partner side rates the client, once: the partner or the specialist, whoever goes
 * first; the other then sees it sent, and by whom. Blind like the client's review: the client sees it only once
 * both reviewed or 72 hours after completion, and the client's review shows here only then (ReceivedReviewCard).
 */
export function ClientRatingCard({ order, userId }: { order: Order; userId: string }) {
  const t = useT();
  const queryClient = useQueryClient();
  const key = ['client-rating', userId, order.id];
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');

  const { data: saved } = useQuery({
    queryKey: key,
    queryFn: () => clientRatingService.get(order.id),
    enabled: order.orderStatus === OrderStatus.COMPLETED,
  });

  const submit = useMutation({
    mutationFn: () => clientRatingService.rate(order.id, rating, comment.trim() || undefined),
    onSuccess: () => {
      toast.success(translate('The client was rated.'));
      void queryClient.invalidateQueries({ queryKey: key });
      // Rating last may publish both reviews: the client's review then shows on the order.
      void queryClient.invalidateQueries({ queryKey: ['partner-assigned-orders'] });
    },
    onError: (error) => {
      const message = (error as { response?: { data?: { message?: string | string[] } } })?.response?.data?.message;
      toast.error((Array.isArray(message) ? message[0] : message) || t('The rating could not be sent'));
      // The partner or specialist may have rated a moment ago: show theirs.
      void queryClient.invalidateQueries({ queryKey: key });
    },
  });

  if (order.orderStatus !== OrderStatus.COMPLETED || !saved) return null;

  if (saved.rating !== null) {
    const by = saved.ratedBy && !saved.ratedBy.isMe ? (saved.ratedBy.name ?? saved.ratedBy.role === 'SPECIALIST' ? t('Your specialist') : t('The partner')) : null;
    return (
      <ReviewCardShell title={t('Rating given to the client')} hint={by ? `${by} ${t('gave the rating.')}` : undefined}>
        <StarRow value={saved.rating!} />
        <ReviewComment text={saved.comment} />
        <ReviewWindowNote order={order} isMineGiven other="the client" />
      </ReviewCardShell>
    );
  }

  if (!isReviewOpen(order)) {
    return <ReviewCardShell title={t('Rate the client')} hint={t('The time to rate on this order has passed.')} />;
  }

  return (
    <ReviewCardShell
      title={t('Rate the client')}
      hint={
        order.counterpartReviewed
          ? 'The client has reviewed you. Once you rate them, both are shown.'
          : 'Either the partner or the specialist can give it.'
      }
      footer={<ReviewSubmitButton label={submit.isPending ? t('Sending...') : t('Send the rating')} disabled={rating === 0 || submit.isPending} onClick={() => submit.mutate()} />}
    >
      <StarRow value={rating} onChange={setRating} label={t('Client rating')} />
      <ReviewCommentInput value={comment} onChange={setComment} maxLength={300} />
      <ReviewWindowNote order={order} isMineGiven={false} other="the client" />
    </ReviewCardShell>
  );
}
