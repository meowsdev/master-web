'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { adminOrdersService, AssignmentMode } from '@/services/admin-orders.service';

/* Keys carry the admin's user id (AGENTS.md §7). */
export function useAssignableProviders(adminId: string, orderId: string) {
  return useQuery({
    queryKey: ['admin-assignable', adminId, orderId],
    queryFn: () => adminOrdersService.getAssignableProviders(orderId),
    // The order may be taken by a provider while the admin looks; a fresh list tells them in time.
    refetchInterval: 10000,
  });
}

/** An order's provider changes, with an offer still waiting; only fetched while the order may still change hands. */
export function useOrderReassignments(adminId: string, orderId: string, isEnabled: boolean) {
  return useQuery({
    queryKey: ['admin-reassignments', adminId, orderId],
    queryFn: () => adminOrdersService.getReassignments(orderId),
    enabled: isEnabled,
    refetchInterval: isEnabled ? 15000 : false,
  });
}

export function useReassignOrder(adminId: string, orderId: string, onSent: () => void) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ providerId, mode, reason }: { providerId: string; mode: AssignmentMode; reason: string }) => adminOrdersService.reassign(orderId, providerId, mode, reason),
    onSuccess: (_result, { mode }) => {
      void queryClient.invalidateQueries({ queryKey: ['admin-orders', adminId] });
      void queryClient.invalidateQueries({ queryKey: ['admin-reassignments', adminId, orderId] });
      void queryClient.invalidateQueries({ queryKey: ['order-status-log', orderId] });
      toast.success(mode === 'OFFER' ? 'নতুন পার্টনারকে অফার পাঠানো হয়েছে। গ্রহণ করলে অর্ডার তার কাছে যাবে।' : 'পার্টনার বদল হয়েছে। আগের পার্টনার সরে গেছেন।');
      onSent();
    },
    onError: (error: unknown) => {
      const message = (error as { response?: { data?: { message?: string | string[] } } })?.response?.data?.message;
      toast.error((Array.isArray(message) ? message[0] : message) ?? 'পার্টনার বদল করা যায়নি');
      void queryClient.invalidateQueries({ queryKey: ['admin-orders', adminId] });
    },
  });
}

export function useAssignOrder(adminId: string, orderId: string, onSent: () => void) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ providerId, mode, visit }: { providerId?: string; mode: AssignmentMode; visit?: { scheduledDate: string; timeSlot: string } }) =>
      adminOrdersService.assign(orderId, providerId, mode, visit),
    onSuccess: (result, { mode }) => {
      void queryClient.invalidateQueries({ queryKey: ['admin-orders', adminId] });
      toast.success(mode === 'OFFER' ? `${result.offeredCount ?? ''} জন প্রোভাইডারকে অফার পাঠানো হয়েছে। কেউ না নিলে পরের দলের কাছে যাবে।` : 'Order assigned to the provider');
      onSent();
    },
    onError: (error: unknown) => {
      const message = (error as { response?: { data?: { message?: string | string[] } } })?.response?.data?.message;
      toast.error((Array.isArray(message) ? message[0] : message) ?? 'Could not send the order');
      // A "no longer waiting" answer means the list is stale.
      void queryClient.invalidateQueries({ queryKey: ['admin-orders', adminId] });
    },
  });
}
