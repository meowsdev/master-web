'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { translate } from '@/lib/i18n';
import { toast } from 'sonner';
import { OrderCounselor, orderCounselorService } from '@/services/order-counselor.service';

const listKey = (userId?: string | null) => ['order-counselors', userId];

/** Every counselor with their running orders (staff only): names the counselor on each order, feeds the handover list. */
export function useOrderCounselors(userId?: string | null) {
  return useQuery<OrderCounselor[]>({
    queryKey: listKey(userId),
    queryFn: orderCounselorService.list,
    enabled: Boolean(userId),
    staleTime: 30_000,
    refetchInterval: 60_000,
  });
}

/** Admin: the "Gets no new orders" switch for one counselor. */
export function useSetCounselorPaused(userId?: string | null) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ counselorId, isPaused }: { counselorId: string; isPaused: boolean }) => orderCounselorService.setPaused(counselorId, isPaused),
    onSuccess: (_saved, { isPaused }) => {
      void queryClient.invalidateQueries({ queryKey: listKey(userId) });
      toast.success(translate(isPaused ? 'You will not get new orders from now on' : 'You will get new orders again'));
    },
    onError: () => toast.error(translate('Not saved, please try again')),
  });
}

/** Staff: give the order to another counselor. */
export function useHandoverOrder(userId?: string | null) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ orderId, counselorId, reason }: { orderId: string; counselorId: string; reason?: string }) => orderCounselorService.handover(orderId, counselorId, reason),
    onSuccess: (_saved, { orderId }) => {
      void queryClient.invalidateQueries({ queryKey: ['admin-orders'] });
      void queryClient.invalidateQueries({ queryKey: listKey(userId) });
      void queryClient.invalidateQueries({ queryKey: ['order-counselor-history', orderId] });
      toast.success(translate('The order was handed over'));
    },
    onError: (error: { response?: { data?: { message?: string } } }) => toast.error(error.response?.data?.message ?? translate('The handover failed, please try again')),
  });
}
