'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { customerRatingService } from '@/services/customer-rating.service';
import { Order, OrderStatus } from '@/types/order.types';
import { isReviewOpen, ReviewCardShell, ReviewComment, ReviewCommentInput, ReviewSubmitButton, ReviewWindowNote, StarRow } from '../order-chat/ReviewCardParts';

/*
 * After a completed order the provider side rates the customer, once: the provider or the technician, whoever goes
 * first; the other then sees it sent, and by whom. Blind like the customer's review: the customer sees it only once
 * both reviewed or 72 hours after completion, and the customer's review shows here only then (ReceivedReviewCard).
 */
export function CustomerRatingCard({ order, userId }: { order: Order; userId: string }) {
  const queryClient = useQueryClient();
  const key = ['customer-rating', userId, order.id];
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');

  const { data: saved } = useQuery({
    queryKey: key,
    queryFn: () => customerRatingService.get(order.id),
    enabled: order.orderStatus === OrderStatus.COMPLETED,
  });

  const submit = useMutation({
    mutationFn: () => customerRatingService.rate(order.id, rating, comment.trim() || undefined),
    onSuccess: () => {
      toast.success('কাস্টমারকে রেটিং দেওয়া হয়েছে।');
      void queryClient.invalidateQueries({ queryKey: key });
      // Rating last may publish both reviews: the customer's review then shows on the order.
      void queryClient.invalidateQueries({ queryKey: ['provider-assigned-orders'] });
    },
    onError: (error) => {
      const message = (error as { response?: { data?: { message?: string | string[] } } })?.response?.data?.message;
      toast.error((Array.isArray(message) ? message[0] : message) || 'রেটিং পাঠানো যায়নি');
      // The provider or technician may have rated a moment ago: show theirs.
      void queryClient.invalidateQueries({ queryKey: key });
    },
  });

  if (order.orderStatus !== OrderStatus.COMPLETED || !saved) return null;

  if (saved.rating !== null) {
    const by = saved.ratedBy && !saved.ratedBy.isMe ? (saved.ratedBy.name ?? (saved.ratedBy.role === 'TECHNICIAN' ? 'আপনার টেকনিশিয়ান' : 'প্রোভাইডার')) : null;
    return (
      <ReviewCardShell title="কাস্টমারকে দেওয়া রেটিং" hint={by ? `${by} রেটিং দিয়েছেন।` : undefined}>
        <StarRow value={saved.rating!} />
        <ReviewComment text={saved.comment} />
        <ReviewWindowNote order={order} isMineGiven other="কাস্টমার" />
      </ReviewCardShell>
    );
  }

  if (!isReviewOpen(order)) {
    return <ReviewCardShell title="কাস্টমারকে রেটিং" hint="এই অর্ডারে রেটিং দেওয়ার সময় শেষ হয়ে গেছে।" />;
  }

  return (
    <ReviewCardShell
      title="কাস্টমারকে রেটিং দিন"
      hint={
        order.counterpartReviewed
          ? 'কাস্টমার আপনাকে রিভিউ দিয়েছেন। আপনি রেটিং দিলেই দুজনেরটা দেখা যাবে।'
          : 'প্রোভাইডার বা টেকনিশিয়ান, যেকোনো একজন দিলেই হবে।'
      }
      footer={<ReviewSubmitButton label={submit.isPending ? 'পাঠানো হচ্ছে...' : 'রেটিং পাঠান'} disabled={rating === 0 || submit.isPending} onClick={() => submit.mutate()} />}
    >
      <StarRow value={rating} onChange={setRating} label="Customer rating" />
      <ReviewCommentInput value={comment} onChange={setComment} maxLength={300} />
      <ReviewWindowNote order={order} isMineGiven={false} other="কাস্টমার" />
    </ReviewCardShell>
  );
}
