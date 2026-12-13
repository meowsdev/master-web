'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { reviewService } from '@/services/review.service';

/** Admin: hide a client review or show it again; every list and rating that shows it is refreshed. */
export function useReviewVisibility() {
  const queryClient = useQueryClient();
  const mutation = useMutation({
    mutationFn: ({ reviewId, isPublic }: { reviewId: string; isPublic: boolean }) => reviewService.setVisibility(reviewId, isPublic),
    onSuccess: (result) => {
<<<<<<< Updated upstream
      toast.success(result.isPublic ? 'রিভিউ আবার পাবলিক হয়েছে।' : 'রিভিউ লুকানো হয়েছে, ক্লায়েন্ট আর দেখবে না।');
=======
      toast.success(result.isPublic ? 'The review is public again.' : 'The review is hidden; clients will not see it.');
>>>>>>> Stashed changes
      void queryClient.invalidateQueries({
        predicate: (query) => {
          const key = String(query.queryKey[0] ?? '');
          return key.startsWith('admin-member') || key.includes('review') || key.startsWith('catalog-main-service') || key === 'super-app-services';
        },
      });
    },
    onError: (error) => {
      const message = (error as { response?: { data?: { message?: string | string[] } } })?.response?.data?.message;
      toast.error((Array.isArray(message) ? message[0] : message) ?? 'It could not be done');
    },
  });
  return { toggle: (reviewId: string, isPublic: boolean) => mutation.mutate({ reviewId, isPublic }), busyReviewId: mutation.isPending ? mutation.variables?.reviewId ?? null : null };
}
