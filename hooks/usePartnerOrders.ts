'use client';

import { useState, useMemo, useEffect, useRef, useCallback } from 'react';
import { translate } from '@/lib/i18n';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { ordersService } from '@/services/orders.service';
import { Order, OrderStatus } from '@/types/order.types';
import { usePartnerOfferAlerts } from '@/hooks/usePartnerOfferAlerts';
import { ORDER_STATUS_LABEL } from '@/components/super-app/order-history/order-status';

interface UsePartnerOrdersProps {
  isPartner: boolean;
  userId?: string | null;
  /** The app's sound (it already respects the Sound Notifications setting). */
  playSound: (type: 'offer') => void;
}

export function usePartnerOrders({ isPartner, userId, playSound }: UsePartnerOrdersProps) {
  const queryClient = useQueryClient();
  // The open order belongs to the signed-in user: after a switch of account nothing stays selected.
  const [selection, setSelection] = useState<{ userId?: string | null; orderId: string | null }>({ userId, orderId: null });
  const activeOrderId = selection.userId === userId ? selection.orderId : null;
  const setActiveOrderId = useCallback((orderId: string | null) => setSelection({ userId, orderId }), [userId]);

  // Fetch only assigned orders for the authenticated partner (auto-polling every 3s)
  const {
    data: orders = [],
    isLoading,
    refetch,
  } = useQuery<Order[]>({
    queryKey: ['partner-assigned-orders', userId],
    queryFn: () => ordersService.getOrders(),
    enabled: isPartner && Boolean(userId),
    // Fallback only: orderOffer / orderAssigned / orderRemoved (usePartnerOfferAlerts) bring a new order in at once.
    refetchInterval: isPartner ? 30000 : false,
    staleTime: 1000 * 2,
  });

  // Currently selected active order
  const activeOrder = useMemo(() => {
    // Nothing is open until the partner picks an order: the landing page shows the empty canvas.
    if (!activeOrderId) return null;
    return orders.find((o) => o.id === activeOrderId) || null;
  }, [orders, activeOrderId]);

  // Real-time audio chime & toast alert when new pending job dispatch arrives
  const previousPendingIdsRef = useRef<Set<string>>(new Set());
  const isFirstLoadRef = useRef(true);

  useEffect(() => {
    if (!isPartner) return;
    const currentPendingIds = new Set(
      orders.filter((o) => o.orderStatus === OrderStatus.PENDING).map((o) => o.id)
    );

    if (isFirstLoadRef.current) {
      previousPendingIdsRef.current = currentPendingIds;
      isFirstLoadRef.current = false;
      if (currentPendingIds.size > 0) {
        playSound('offer');

        toast.info(
          `🔔 ${translate('You have')} ${currentPendingIds.size} ${translate('pending job dispatch(es) waiting! Tap to review & accept.')}`,
          { duration: 7000 }
        );
      }
      return;
    }

    // Check if new pending orders arrived
    const newArrivals = Array.from(currentPendingIds).filter(
      (id) => !previousPendingIdsRef.current.has(id)
    );

    if (newArrivals.length > 0) {
      const newOrder = orders.find((o) => o.id === newArrivals[0]);
      playSound('offer');

      toast.info(
        `🔔 ${translate('New Job Dispatch')}: “${newOrder?.service?.name || translate('On-Demand Service')}” (৳${
          newOrder?.totalPrice || 500
        })! ${translate('Tap to accept.')}`,
        { duration: 7000 }
      );
    }

    previousPendingIdsRef.current = currentPendingIds;
  }, [orders, isPartner, playSound]);

  usePartnerOfferAlerts({ isPartner, userId, pendingCount: orders.filter((o) => o.orderStatus === OrderStatus.PENDING).length, playSound });

  // Update order status mutation
  const updateStatusMutation = useMutation({
    mutationFn: ({ orderId, status }: { orderId: string; status: OrderStatus }) =>
      ordersService.updateStatus(orderId, status),
    onSuccess: (updated) => {
      queryClient.invalidateQueries({ queryKey: ['partner-assigned-orders'] });
      queryClient.invalidateQueries({ queryKey: ['my-orders-drawer'] });
      // The order number the partner sees on screen, and the status in words.
      toast.success(`${translate('Order')} #${updated.referenceCode ?? updated.id.slice(0, 8).toUpperCase()}: ${translate(ORDER_STATUS_LABEL[updated.orderStatus]?.text ?? updated.orderStatus)}`);
    },
    onError: (err: unknown) => {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        translate('Failed to update order status');
      toast.error(msg);
    },
  });

  const handleUpdateStatus = async (status: OrderStatus) => {
    if (!activeOrderId) return;
    await updateStatusMutation.mutateAsync({ orderId: activeOrderId, status });
  };

  return {
    orders,
    isLoading,
    refetch,
    activeOrderId,
    setActiveOrderId,
    activeOrder,
    handleUpdateStatus,
    isUpdatingStatus: updateStatusMutation.isPending,
  };
}
