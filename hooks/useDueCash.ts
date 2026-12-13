'use client';

import { useEffect, useRef } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { getChatSocket } from '@/lib/socket';
import { adminDueCashService, partnerWalletService } from '@/services/partner-wallet.service';
import { adminPendingRequestsKey, adminRequestCountsKey } from './useAdminRequests';

const apiMessage = (error: unknown, fallback: string) => {
  const message = (error as { response?: { data?: { message?: string | string[] } } })?.response?.data?.message;
  return (Array.isArray(message) ? message[0] : message) || fallback;
};

/** Partner: the most they can pay in cash now, who it goes to, and cash waiting (owner, 2026-12-09). */
export function useMyDueCash(userId: string | undefined, enabled: boolean) {
  return useQuery({ queryKey: ['partner-due-cash', userId], queryFn: partnerWalletService.getMyDueCash, enabled: Boolean(userId) && enabled });
}

/** Partner: their pay history (cash and online). */
export function useMyDuePayments(userId: string | undefined) {
  return useQuery({ queryKey: ['partner-due-payments', userId], queryFn: partnerWalletService.getMyDuePayments, enabled: Boolean(userId) });
}

<<<<<<< Updated upstream
/** Staff: a partner's pay history, with "টাকা পেয়েছি" / "পাইনি" on the waiting cash ones they may answer. */
=======
/** Staff: a partner's pay history, with "I received the money" / "I did not get it" on the waiting cash ones they may answer. */
>>>>>>> Stashed changes
export function usePartnerDuePayments(staffId: string | undefined, partnerUserId: string) {
  return useQuery({ queryKey: ['partner-due-payments-staff', staffId, partnerUserId], queryFn: () => adminDueCashService.listForPartner(partnerUserId), enabled: Boolean(staffId) });
}

export function usePayDueCash(userId: string | undefined, onDone?: () => void) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (amount: number) => partnerWalletService.payDueCash(amount),
    onSuccess: (data) => {
      queryClient.setQueryData(['partner-due-cash', userId], data);
      void queryClient.invalidateQueries({ queryKey: ['partner-wallet', userId] });
      void queryClient.invalidateQueries({ queryKey: ['partner-due-payments', userId] });
<<<<<<< Updated upstream
      toast.success('ক্যাশ জমার রিকোয়েস্ট কাউন্সিলরের কাছে গেছে। তিনি গ্রহণ করলে ডিউ কমবে।');
=======
      toast.success('The cash deposit request went to the counselor. The due drops once they accept it.');
>>>>>>> Stashed changes
      onDone?.();
    },
    onError: (error) => toast.error(apiMessage(error, 'The request could not be sent')),
  });
}

/** Staff: an order's cash due payments (who took the cash). */
export function useOrderDueCash(staffId: string | undefined, orderId: string) {
  return useQuery({ queryKey: ['order-due-cash', staffId, orderId], queryFn: () => adminDueCashService.listForOrder(orderId), enabled: Boolean(staffId) });
}

/** Accept or reject a cash payment: from an order's details, or right in the "Requests" list (orderId null there). */
export function useDecideDueCash(staffId: string | undefined, orderId: string | null) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, isReceived }: { id: string; isReceived: boolean }) => adminDueCashService.decide(id, isReceived),
    onSuccess: (result) => {
      void queryClient.invalidateQueries({ queryKey: orderId ? ['order-due-cash', staffId, orderId] : ['order-due-cash', staffId] });
      void queryClient.invalidateQueries({ queryKey: ['admin-member', staffId] });
      void queryClient.invalidateQueries({ queryKey: adminRequestCountsKey(staffId) });
      void queryClient.invalidateQueries({ queryKey: adminPendingRequestsKey(staffId) });
      void queryClient.invalidateQueries({ queryKey: ['partner-due-payments-staff', staffId] });
<<<<<<< Updated upstream
      toast.success(result.status === 'CONFIRMED' ? 'ক্যাশ গ্রহণ করা হয়েছে, পার্টনারের ডিউ কমেছে' : 'রিকোয়েস্ট বাতিল করা হয়েছে');
=======
      toast.success(result.status === 'CONFIRMED' ? "The cash was accepted and the partner's due has dropped" : 'The request was cancelled');
>>>>>>> Stashed changes
    },
    onError: (error) => toast.error(apiMessage(error, 'It could not be saved')),
  });
}

interface DueCashRequestAlert {
  id: string;
  /** The partner's latest cash order, where it is recorded; null when they have none. */
  orderId: string | null;
  referenceCode: string | null;
  partnerName: string | null;
  amount: number;
}

/** Staff: a partner says they paid cash for an order this person looks after: a popup that opens the order. */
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
      // It is also a row of the "Requests" list, with its count.
      void queryClient.invalidateQueries({ queryKey: adminRequestCountsKey(staffId) });
      void queryClient.invalidateQueries({ queryKey: adminPendingRequestsKey(staffId) });
<<<<<<< Updated upstream
      toast.warning('ক্যাশ জমার রিকোয়েস্ট', {
        description: `${alert.partnerName ?? 'পার্টনার'}${alert.referenceCode ? ` · #${alert.referenceCode}` : ''} · ৳${alert.amount.toLocaleString('en-US')}`,
=======
      toast.warning('Cash deposit request', {
        description: `${alert.partnerName ?? 'Partner'}${alert.referenceCode ? ` · #${alert.referenceCode}` : ''} · ৳${alert.amount.toLocaleString('en-US')}`,
>>>>>>> Stashed changes
        duration: 15000,
        action: { label: 'View', onClick: () => openRef.current(orderId) },
      });
    };
    socket.on('dueCashRequest', handle);
    return () => {
      socket.off('dueCashRequest', handle);
    };
  }, [staffId, queryClient]);
}

/** Partner: their cash payment was accepted or rejected. */
export function useDueCashAnsweredSocket(userId: string | undefined) {
  const queryClient = useQueryClient();
  useEffect(() => {
    if (!userId) return;
    const socket = getChatSocket();
    if (!socket) return;
    const handle = (event: { status: string; amount: number; referenceCode?: string }) => {
      void queryClient.invalidateQueries({ queryKey: ['partner-wallet', userId] });
      void queryClient.invalidateQueries({ queryKey: ['partner-due-cash', userId] });
      void queryClient.invalidateQueries({ queryKey: ['partner-due-payments', userId] });
      const amount = `৳${event.amount.toLocaleString('en-US')}`;
      if (event.status === 'CONFIRMED') toast.success(`Cash ${amount} accepted${event.referenceCode ? ` (#${event.referenceCode})` : ''}. The due has dropped.`);
      else toast.error(`The request for cash ${amount} was cancelled${event.referenceCode ? ` (#${event.referenceCode})` : ''}.`);
    };
    socket.on('dueCashUpdated', handle);
    return () => {
      socket.off('dueCashUpdated', handle);
    };
  }, [userId, queryClient]);
}
