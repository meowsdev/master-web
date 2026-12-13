'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { adminOrdersService, AssignmentMode } from '@/services/admin-orders.service';

/* Keys carry the admin's user id (AGENTS.md §7). */
export function useAssignablePartners(adminId: string, orderId: string) {
  return useQuery({
    queryKey: ['admin-assignable', adminId, orderId],
    queryFn: () => adminOrdersService.getAssignablePartners(orderId),
    // The order may be taken by a partner while the admin looks; a fresh list tells them in time.
    refetchInterval: 10000,
  });
}

/** An order's partner changes, with an offer still waiting; only fetched while the order may still change hands. */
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
    mutationFn: ({ partnerId, mode, reason }: { partnerId: string; mode: AssignmentMode; reason: string }) => adminOrdersService.reassign(orderId, partnerId, mode, reason),
    onSuccess: (_result, { mode }) => {
      void queryClient.invalidateQueries({ queryKey: ['admin-orders', adminId] });
      void queryClient.invalidateQueries({ queryKey: ['admin-reassignments', adminId, orderId] });
      void queryClient.invalidateQueries({ queryKey: ['order-status-log', orderId] });
      toast.success(mode === 'OFFER' ? 'The offer was sent to the new partner. If they accept, the order goes to them.' : 'The partner was changed. The previous partner has been removed.');
      onSent();
    },
    onError: (error: unknown) => {
      const message = (error as { response?: { data?: { message?: string | string[] } } })?.response?.data?.message;
      toast.error((Array.isArray(message) ? message[0] : message) ?? 'The partner could not be changed');
      void queryClient.invalidateQueries({ queryKey: ['admin-orders', adminId] });
    },
  });
}

export function useAssignOrder(adminId: string, orderId: string, onSent: () => void) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ partnerId, mode, visit }: { partnerId?: string; mode: AssignmentMode; visit?: { scheduledDate: string; timeSlot: string } }) =>
      adminOrdersService.assign(orderId, partnerId, mode, visit),
    onSuccess: (result, { mode }) => {
      void queryClient.invalidateQueries({ queryKey: ['admin-orders', adminId] });
<<<<<<< Updated upstream
      toast.success(mode === 'OFFER' ? `${result.offeredCount ?? ''} জন পার্টনারকে অফার পাঠানো হয়েছে। কেউ না নিলে পরের দলের কাছে যাবে।` : 'Order assigned to the partner');
=======
      toast.success(mode === 'OFFER' ? `The offer was sent to ${result.offeredCount ?? ''} partners. If nobody takes it, it goes to the next group.` : 'Order assigned to the partner');
>>>>>>> Stashed changes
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
