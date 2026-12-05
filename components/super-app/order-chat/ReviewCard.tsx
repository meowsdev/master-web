'use client';

import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { reviewService } from '@/services/review.service';
import { Order } from '@/types/order.types';
import { isReviewOpen, ReviewCardShell, ReviewComment, ReviewCommentInput, ReviewSubmitButton, ReviewWindowNote, StarRow } from './ReviewCardParts';

const apiErrorMessage = (error: unknown) => {
  const message = (error as { response?: { data?: { message?: string | string[] } } })?.response?.data?.message;
  return (Array.isArray(message) ? message[0] : message) || 'রিভিউ পাঠানো যায়নি';
};

/*
 * The customer's one review of a completed order (blind: the provider side sees it only once both reviewed, or 72
 * hours after completion). Before it is sent: stars, a comment and the button. After: their own review, read-only,
 * with when it will be published. Once the time is over without one: a short note.
 */
export function ReviewCard({ order, userId }: { order: Order; userId: string }) {
  const queryClient = useQueryClient();
  const sentReview = order.providerReview;
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');

  const submitReview = useMutation({
    mutationFn: () => reviewService.createReview({ orderId: order.id, customerRating: rating, reviewComment: comment.trim() || undefined }),
    onSuccess: () => {
      toast.success('আপনার রিভিউয়ের জন্য ধন্যবাদ!');
      void queryClient.invalidateQueries({ queryKey: ['my-orders-drawer', userId] });
    },
    onError: (error) => toast.error(apiErrorMessage(error)),
  });

  if (sentReview) {
    return (
      <ReviewCardShell title="আপনার রিভিউ">
        <StarRow value={sentReview.customerRating} />
        <ReviewComment text={sentReview.reviewComment} />
        <ReviewWindowNote order={order} isMineGiven other="সার্ভিস প্রদানকারী" />
      </ReviewCardShell>
    );
  }

  if (!isReviewOpen(order)) {
    return <ReviewCardShell title="রিভিউ" hint="এই অর্ডারে রিভিউ দেওয়ার সময় শেষ হয়ে গেছে।" />;
  }

  return (
    <ReviewCardShell
      title="আপনার মূল্যবান মতামত দিন"
      hint={order.counterpartReviewed ? 'সার্ভিস প্রদানকারী আপনাকে রেটিং দিয়েছেন। আপনি রিভিউ দিলেই দুজনেরটা দেখা যাবে।' : 'কাজটা কেমন হয়েছে?'}
      footer={<ReviewSubmitButton label={submitReview.isPending ? 'পাঠানো হচ্ছে...' : 'রিভিউ পাঠান'} disabled={rating === 0 || submitReview.isPending} onClick={() => submitReview.mutate()} />}
    >
      <StarRow value={rating} onChange={setRating} />
      <ReviewCommentInput value={comment} onChange={setComment} maxLength={500} />
      <ReviewWindowNote order={order} isMineGiven={false} other="সার্ভিস প্রদানকারী" />
    </ReviewCardShell>
  );
}
