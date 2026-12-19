'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { orderSpecialistService } from '@/services/order-specialist.service';
import { translate } from '@/lib/i18n';

/* Keys carry the signed-in user's id (AGENTS.md §7). */
export function useOrderSpecialists(userId: string, orderId: string) {
  return useQuery({
    queryKey: ['order-specialists', userId, orderId],
    queryFn: () => orderSpecialistService.list(orderId),
  });
}

export function useSetOrderSpecialist(userId: string, orderId: string, onDone: () => void) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (specialistId: string | null) => orderSpecialistService.set(orderId, specialistId),
    onSuccess: (_result, specialistId) => {
      // The order card and its tab name show the worker, so the orders are read again.
      void queryClient.invalidateQueries({ queryKey: ['partner-assigned-orders', userId] });
      void queryClient.invalidateQueries({ queryKey: ['order-specialists', userId, orderId] });
      void queryClient.invalidateQueries({ queryKey: ['admin-orders', userId] });
      toast.success(translate(specialistId ? 'Worker assigned' : 'Worker removed from the order'));
      onDone();
    },
    onError: (error: unknown) => {
      const message = (error as { response?: { data?: { message?: string | string[] } } })?.response?.data?.message;
      toast.error((Array.isArray(message) ? message[0] : message) ?? translate('Could not change the worker'));
    },
  });
}
