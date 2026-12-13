'use client';

import { useState } from 'react';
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
<<<<<<< Updated upstream
      toast.success('ক্লায়েন্টকে রেটিং দেওয়া হয়েছে।');
=======
      toast.success('The client was rated.');
>>>>>>> Stashed changes
      void queryClient.invalidateQueries({ queryKey: key });
      // Rating last may publish both reviews: the client's review then shows on the order.
      void queryClient.invalidateQueries({ queryKey: ['partner-assigned-orders'] });
    },
    onError: (error) => {
      const message = (error as { response?: { data?: { message?: string | string[] } } })?.response?.data?.message;
<<<<<<< Updated upstream
      toast.error((Array.isArray(message) ? message[0] : message) || 'রেটিং পাঠানো যায়নি');
=======
      toast.error((Array.isArray(message) ? message[0] : message) || 'The rating could not be sent');
>>>>>>> Stashed changes
      // The partner or specialist may have rated a moment ago: show theirs.
      void queryClient.invalidateQueries({ queryKey: key });
    },
  });

  if (order.orderStatus !== OrderStatus.COMPLETED || !saved) return null;

  if (saved.rating !== null) {
<<<<<<< Updated upstream
    const by = saved.ratedBy && !saved.ratedBy.isMe ? (saved.ratedBy.name ?? (saved.ratedBy.role === 'SPECIALIST' ? 'আপনার স্পেশালিস্ট' : 'পার্টনার')) : null;
    return (
      <ReviewCardShell title="ক্লায়েন্টকে দেওয়া রেটিং" hint={by ? `${by} রেটিং দিয়েছেন।` : undefined}>
        <StarRow value={saved.rating!} />
        <ReviewComment text={saved.comment} />
        <ReviewWindowNote order={order} isMineGiven other="ক্লায়েন্ট" />
=======
    const by = saved.ratedBy && !saved.ratedBy.isMe ? (saved.ratedBy.name ?? (saved.ratedBy.role === 'SPECIALIST' ? 'Your specialist' : 'The partner')) : null;
    return (
      <ReviewCardShell title="Rating given to the client" hint={by ? `${by} gave the rating.` : undefined}>
        <StarRow value={saved.rating!} />
        <ReviewComment text={saved.comment} />
        <ReviewWindowNote order={order} isMineGiven other="the client" />
>>>>>>> Stashed changes
      </ReviewCardShell>
    );
  }

  if (!isReviewOpen(order)) {
<<<<<<< Updated upstream
    return <ReviewCardShell title="ক্লায়েন্টকে রেটিং" hint="এই অর্ডারে রেটিং দেওয়ার সময় শেষ হয়ে গেছে।" />;
=======
    return <ReviewCardShell title="Rate the client" hint="The time to rate on this order has passed." />;
>>>>>>> Stashed changes
  }

  return (
    <ReviewCardShell
<<<<<<< Updated upstream
      title="ক্লায়েন্টকে রেটিং দিন"
      hint={
        order.counterpartReviewed
          ? 'ক্লায়েন্ট আপনাকে রিভিউ দিয়েছেন। আপনি রেটিং দিলেই দুজনেরটা দেখা যাবে।'
          : 'পার্টনার বা স্পেশালিস্ট, যেকোনো একজন দিলেই হবে।'
      }
      footer={<ReviewSubmitButton label={submit.isPending ? 'পাঠানো হচ্ছে...' : 'রেটিং পাঠান'} disabled={rating === 0 || submit.isPending} onClick={() => submit.mutate()} />}
    >
      <StarRow value={rating} onChange={setRating} label="Client rating" />
      <ReviewCommentInput value={comment} onChange={setComment} maxLength={300} />
      <ReviewWindowNote order={order} isMineGiven={false} other="ক্লায়েন্ট" />
=======
      title="Rate the client"
      hint={
        order.counterpartReviewed
          ? 'The client has reviewed you. Once you rate them, both are shown.'
          : 'Either the partner or the specialist can give it.'
      }
      footer={<ReviewSubmitButton label={submit.isPending ? 'Sending...' : 'Send the rating'} disabled={rating === 0 || submit.isPending} onClick={() => submit.mutate()} />}
    >
      <StarRow value={rating} onChange={setRating} label="Client rating" />
      <ReviewCommentInput value={comment} onChange={setComment} maxLength={300} />
      <ReviewWindowNote order={order} isMineGiven={false} other="the client" />
>>>>>>> Stashed changes
    </ReviewCardShell>
  );
}
