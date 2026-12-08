'use client';

import { useEffect, useRef } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { getChatSocket } from '@/lib/socket';
import { adminDueCashService, providerWalletService } from '@/services/provider-wallet.service';
import { adminPendingRequestsKey, adminRequestCountsKey } from './useAdminRequests';

const apiMessage = (error: unknown, fallback: string) => {
  const message = (error as { response?: { data?: { message?: string | string[] } } })?.response?.data?.message;
  return (Array.isArray(message) ? message[0] : message) || fallback;
};

/** Provider: the most they can pay in cash now, who it goes to, and cash waiting (owner, 2026-12-09). */
export function useMyDueCash(userId: string | undefined, enabled: boolean) {
  return useQuery({ queryKey: ['provider-due-cash', userId], queryFn: providerWalletService.getMyDueCash, enabled: Boolean(userId) && enabled });
}

/** Provider: their pay history (cash and online). */
export function useMyDuePayments(userId: string | undefined) {
  return useQuery({ queryKey: ['provider-due-payments', userId], queryFn: providerWalletService.getMyDuePayments, enabled: Boolean(userId) });
}

/** Staff: a provider's pay history, with "টাকা পেয়েছি" / "পাইনি" on the waiting cash ones they may answer. */
export function useProviderDuePayments(staffId: string | undefined, providerUserId: string) {
  return useQuery({ queryKey: ['provider-due-payments-staff', staffId, providerUserId], queryFn: () => adminDueCashService.listForProvider(providerUserId), enabled: Boolean(staffId) });
}

export function usePayDueCash(userId: string | undefined, onDone?: () => void) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (amount: number) => providerWalletService.payDueCash(amount),
    onSuccess: (data) => {
      queryClient.setQueryData(['provider-due-cash', userId], data);
      void queryClient.invalidateQueries({ queryKey: ['provider-wallet', userId] });
      void queryClient.invalidateQueries({ queryKey: ['provider-due-payments', userId] });
      toast.success('ক্যাশ জমার রিকোয়েস্ট কাউন্সিলরের কাছে গেছে। তিনি গ্রহণ করলে ডিউ কমবে।');
      onDone?.();
    },
    onError: (error) => toast.error(apiMessage(error, 'রিকোয়েস্ট পাঠানো যায়নি')),
  });
}

/** Staff: an order's cash due payments (who took the cash). */
export function useOrderDueCash(staffId: string | undefined, orderId: string) {
  return useQuery({ queryKey: ['order-due-cash', staffId, orderId], queryFn: () => adminDueCashService.listForOrder(orderId), enabled: Boolean(staffId) });
}

/** Accept or reject a cash payment: from an order's details, or right in the "রিকোয়েস্ট" list (orderId null there). */
export function useDecideDueCash(staffId: string | undefined, orderId: string | null) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, isReceived }: { id: string; isReceived: boolean }) => adminDueCashService.decide(id, isReceived),
    onSuccess: (result) => {
      void queryClient.invalidateQueries({ queryKey: orderId ? ['order-due-cash', staffId, orderId] : ['order-due-cash', staffId] });
      void queryClient.invalidateQueries({ queryKey: ['admin-member', staffId] });
      void queryClient.invalidateQueries({ queryKey: adminRequestCountsKey(staffId) });
      void queryClient.invalidateQueries({ queryKey: adminPendingRequestsKey(staffId) });
      void queryClient.invalidateQueries({ queryKey: ['provider-due-payments-staff', staffId] });
      toast.success(result.status === 'CONFIRMED' ? 'ক্যাশ গ্রহণ করা হয়েছে, প্রোভাইডারের ডিউ কমেছে' : 'রিকোয়েস্ট বাতিল করা হয়েছে');
    },
    onError: (error) => toast.error(apiMessage(error, 'সেভ করা যায়নি')),
  });
}

interface DueCashRequestAlert {
  id: string;
  /** The provider's latest cash order, where it is recorded; null when they have none. */
  orderId: string | null;
  referenceCode: string | null;
  providerName: string | null;
  amount: number;
}

/** Staff: a provider says they paid cash for an order this person looks after: a popup that opens the order. */
export function useDueCashRequestSocket(staffId: string | undefined, onOpen: (orderId: string | null) => void) {
  const queryClient = useQueryClient();
  const openRef = useRef(onOpen);
  useEffect(() => {
    openRef.current = onOpen;
  }, [onOpen]);

  useEffect(() => {
    if (!staffId) return;
    const socket = getChatSocket();
    if (!socket) return;
    const handle = (alert: DueCashRequestAlert) => {
      const orderId = alert.orderId;
      if (orderId) void queryClient.invalidateQueries({ queryKey: ['order-due-cash', staffId, orderId] });
      // It is also a row of the "রিকোয়েস্ট" list, with its count.
      void queryClient.invalidateQueries({ queryKey: adminRequestCountsKey(staffId) });
      void queryClient.invalidateQueries({ queryKey: adminPendingRequestsKey(staffId) });
      toast.warning('ক্যাশ জমার রিকোয়েস্ট', {
        description: `${alert.providerName ?? 'প্রোভাইডার'}${alert.referenceCode ? ` · #${alert.referenceCode}` : ''} · ৳${alert.amount.toLocaleString('en-US')}`,
        duration: 15000,
        action: { label: 'দেখুন', onClick: () => openRef.current(orderId) },
      });
    };
    socket.on('dueCashRequest', handle);
    return () => {
      socket.off('dueCashRequest', handle);
    };
  }, [staffId, queryClient]);
}

/** Provider: their cash payment was accepted or rejected. */
export function useDueCashAnsweredSocket(userId: string | undefined) {
  const queryClient = useQueryClient();
  useEffect(() => {
    if (!userId) return;
    const socket = getChatSocket();
    if (!socket) return;
    const handle = (event: { status: string; amount: number; referenceCode?: string }) => {
      void queryClient.invalidateQueries({ queryKey: ['provider-wallet', userId] });
      void queryClient.invalidateQueries({ queryKey: ['provider-due-cash', userId] });
      void queryClient.invalidateQueries({ queryKey: ['provider-due-payments', userId] });
      const amount = `৳${event.amount.toLocaleString('en-US')}`;
      if (event.status === 'CONFIRMED') toast.success(`ক্যাশ ${amount} গ্রহণ করা হয়েছে${event.referenceCode ? ` (#${event.referenceCode})` : ''}। ডিউ কমেছে।`);
      else toast.error(`ক্যাশ ${amount} এর রিকোয়েস্ট বাতিল হয়েছে${event.referenceCode ? ` (#${event.referenceCode})` : ''}।`);
    };
    socket.on('dueCashUpdated', handle);
    return () => {
      socket.off('dueCashUpdated', handle);
    };
  }, [userId, queryClient]);
}
