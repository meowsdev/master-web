'use client';

import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { reviewService } from '@/services/review.service';
import { Order } from '@/types/order.types';
import { isReviewOpen, ReviewCardShell, ReviewComment, ReviewCommentInput, ReviewSubmitButton, ReviewWindowNote, StarRow } from './ReviewCardParts';

const apiErrorMessage = (error: unknown) => {
  const message = (error as { response?: { data?: { message?: string | string[] } } })?.response?.data?.message;
  return (Array.isArray(message) ? message[0] : message) || 'The review could not be sent';
};

/*
 * The client's one review of a completed order (blind: the partner side sees it only once both reviewed, or 72
 * hours after completion). Before it is sent: stars, a comment and the button. After: their own review, read-only,
 * with when it will be published. Once the time is over without one: a short note.
 */
export function ReviewCard({ order, userId }: { order: Order; userId: string }) {
  const queryClient = useQueryClient();
  const sentReview = order.partnerReview;
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');

  const submitReview = useMutation({
    mutationFn: () => reviewService.createReview({ orderId: order.id, clientRating: rating, reviewComment: comment.trim() || undefined }),
    onSuccess: () => {
      toast.success('Thank you for your review!');
      void queryClient.invalidateQueries({ queryKey: ['my-orders-drawer', userId] });
    },
    onError: (error) => toast.error(apiErrorMessage(error)),
  });

  if (sentReview) {
    return (
<<<<<<< Updated upstream
      <ReviewCardShell title="আপনার রিভিউ">
=======
      <ReviewCardShell title="Your review">
>>>>>>> Stashed changes
        <StarRow value={sentReview.clientRating} />
        <ReviewComment text={sentReview.reviewComment} />
        <ReviewWindowNote order={order} isMineGiven other="the service provider" />
      </ReviewCardShell>
    );
  }

  if (!isReviewOpen(order)) {
    return <ReviewCardShell title="Review" hint="The time to review this order has passed." />;
  }

  return (
    <ReviewCardShell
      title="Tell us what you think"
      hint={order.counterpartReviewed ? 'The service provider rated you. Both reviews become visible once you give yours.' : 'How was the work?'}
      footer={<ReviewSubmitButton label={submitReview.isPending ? 'Sending...' : 'Send the review'} disabled={rating === 0 || submitReview.isPending} onClick={() => submitReview.mutate()} />}
    >
      <StarRow value={rating} onChange={setRating} />
      <ReviewCommentInput value={comment} onChange={setComment} maxLength={500} />
      <ReviewWindowNote order={order} isMineGiven={false} other="the service provider" />
    </ReviewCardShell>
  );
}
