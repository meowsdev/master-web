'use client';

import { useEffect, useState } from 'react';
import { translate, useT } from '@/lib/i18n';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { usePartnerWallet } from '@/hooks/usePartnerWallet';
import { formatTaka } from '@/components/modals/place-order/format-taka';
import { ordersService } from '@/services/orders.service';
import { Order, OrderStatus } from '@/types/order.types';
import { PartnerPayDueDialog } from './PartnerPayDueDialog';

interface PartnerPendingActionsProps {
  order: Order;
  userId: string;
  onUpdateStatus: (status: OrderStatus) => Promise<void>;
  isUpdatingStatus: boolean;
}

/** "1:12" left on the offer, ticking; null when the offer has no end time. */
function useOfferCountdown(expiresAt?: string | null) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!expiresAt) return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [expiresAt]);
  if (!expiresAt) return null;
  const seconds = Math.max(0, Math.ceil((new Date(expiresAt).getTime() - now) / 1000));
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}

/** How many of these other running orders are booked for the same visit day and time slot as this one. */
function sameSlotOrders(order: Order, others: Order[]) {
  const day = order.bookingDetail?.scheduledDate?.slice(0, 10);
  const slot = order.bookingDetail?.timeSlot;
  if (!day || !slot) return 0;
  return others.filter(
    (other) =>
      other.id !== order.id &&
      (other.orderStatus === OrderStatus.ACCEPTED || other.orderStatus === OrderStatus.IN_PROGRESS) &&
      other.bookingDetail?.scheduledDate?.slice(0, 10) === day &&
      other.bookingDetail?.timeSlot === slot,
  ).length;
}

/*
 * Accept / Decline for a new order, on its card. The order was offered to several partners at once:
 * Accept starts the work if you are first (the backend decides), and Decline only turns down your own
 * offer, so the order stays open for the others. Accepting starts the work at once.
 * With a negative wallet the order still arrives, but Accept becomes "Pay due": once the previous due is
 * paid, Accept comes back (the backend refuses the accept until then anyway).
 */
export function PartnerPendingActions({ order, userId, onUpdateStatus, isUpdatingStatus }: PartnerPendingActionsProps) {
  const t = useT();
  const queryClient = useQueryClient();
  const timeLeft = useOfferCountdown(order.myOfferExpiresAt);
  const { dueAmount } = usePartnerWallet(userId);
  const [isPayOpen, setIsPayOpen] = useState(false);
  const hasDue = dueAmount > 0;

  const decline = useMutation({
    mutationFn: () => ordersService.declineOffer(order.id),
    onSuccess: () => {
      toast.info(translate('You declined this order. It stays open for other partners.'));
      queryClient.invalidateQueries({ queryKey: ['partner-assigned-orders', userId] });
    },
    onError: (error) => {
      const message = (error as { response?: { data?: { message?: string | string[] } } })?.response?.data?.message;
      toast.error((Array.isArray(message) ? message[0] : message) || translate('Could not decline this order'));
    },
  });

  if (order.orderStatus !== OrderStatus.PENDING) return null;
  const isBusy = isUpdatingStatus || decline.isPending;
  // Their other running orders booked for the same day and slot. Only a reminder: they may still accept (a team can
  // take several at once), but each one has to be reached on time.
  const sameSlotCount = sameSlotOrders(order, queryClient.getQueryData<Order[]>(['partner-assigned-orders', userId]) ?? []);

  return (
    <div className="flex flex-wrap items-center gap-[8px]">
      {order.isReassignOffer && (
        <p className="w-full rounded-[8px] bg-secondary/40 px-[10px] py-[6px] text-[12px] font-medium text-ink">
          The previous partner did not arrive on time, so an admin is giving you the order. If you accept, the arrival clock starts now.
        </p>
      )}
      {sameSlotCount > 0 && (
        <p className="w-full rounded-[8px] bg-[#fff4e5] px-[10px] py-[6px] text-[12px] font-medium text-[#b7791f]">
          You have {sameSlotCount.toLocaleString('en-GB')} more orders on this day at this time. You can take it, but you must arrive on time for each, or it counts as late.
        </p>
      )}
      {hasDue && (
        <p className="w-full text-[13px] font-medium text-[#d64545]">
          Pay the earlier due of {formatTaka(dueAmount)}, then you can accept this order.
        </p>
      )}
      {hasDue ? (
        <button type="button" disabled={isBusy} onClick={() => setIsPayOpen(true)} className="btn-solid-ink cursor-pointer rounded-[10px] bg-ink px-[18px] py-[8px] text-[14px] font-semibold text-white disabled:cursor-not-allowed">
          Pay due {formatTaka(dueAmount)}
        </button>
      ) : (
        <button type="button" disabled={isBusy} onClick={() => onUpdateStatus(OrderStatus.IN_PROGRESS)} className="btn-solid-ink cursor-pointer rounded-[10px] bg-ink px-[18px] py-[8px] text-[14px] font-semibold text-white disabled:cursor-not-allowed">
          {t('Accept')}
        </button>
      )}
      <button type="button" disabled={isBusy} onClick={() => decline.mutate()} className="cursor-pointer rounded-[10px] border border-chip bg-white px-[18px] py-[8px] text-[14px] font-semibold text-ink hover:bg-surface disabled:cursor-not-allowed disabled:opacity-50">
        {t('Decline')}
      </button>
      {timeLeft && <span className="text-[13px] font-medium text-muted">Respond within {timeLeft}</span>}
      {isPayOpen && (
        <PartnerPayDueDialog dueAmount={dueAmount} onClose={() => setIsPayOpen(false)} />
      )}
    </div>
  );
}
