'use client';

import { useEffect } from 'react';
import { translate } from '@/lib/i18n';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { getChatSocket } from '@/lib/socket';
import { setTabTitleCount } from '@/lib/tab-title';

interface PartnerOfferAlertsProps {
  isPartner: boolean;
  userId?: string | null;
  /** New orders waiting for this partner's answer: shown in the browser tab title. */
  pendingCount: number;
  /** The app's sound (it already respects the Sound Notifications setting). */
  playSound: (type: 'offer') => void;
}

/**
 * Makes a new order reach a partner's open app at once. The backend sends `orderOffer` to the partner's
 * private socket room the moment the offer is saved; we only refresh the order list, and the list's own
 * new-order check plays the sound and shows the toast (one alert path, never two). If the socket is down,
 * the list's regular refresh still brings the order in. The tab title shows how many orders are waiting.
 */
export function usePartnerOfferAlerts({ isPartner, userId, pendingCount, playSound }: PartnerOfferAlertsProps) {
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!isPartner || !userId) return;
    const socket = getChatSocket();
    if (!socket) return;

    const refreshOrders = () => void queryClient.invalidateQueries({ queryKey: ['partner-assigned-orders', userId] });
    // An admin gave this partner an order directly. It is already theirs (not a pending offer), so the list's
    // new-offer check stays quiet: tell them here.
    const handleAssigned = (info: { referenceCode?: string | null; serviceName?: string | null }) => {
      refreshOrders();
      playSound('offer');
      toast.info(`📌 ${translate('An order was assigned to you')}${info.serviceName ? `: ${info.serviceName}` : ''}${info.referenceCode ? ` (#${info.referenceCode})` : ''}`, { duration: 8000 });
    };
    // An admin gave one of this partner's orders to someone else (they had not arrived): it leaves their list.
    const handleRemoved = (info: { referenceCode?: string | null }) => {
      refreshOrders();
      toast.warning(`${translate('Order')}${info.referenceCode ? ` #${info.referenceCode}` : ''} ${translate('went to another partner. It will no longer be in your list.')}`, { duration: 10000 });
    };
    socket.on('orderOffer', refreshOrders);
    socket.on('orderAssigned', handleAssigned);
    socket.on('orderRemoved', handleRemoved);
    // An offer sent while the connection was down is picked up as soon as it is back.
    socket.on('connect', refreshOrders);
    return () => {
      socket.off('orderOffer', refreshOrders);
      socket.off('orderAssigned', handleAssigned);
      socket.off('orderRemoved', handleRemoved);
      socket.off('connect', refreshOrders);
    };
  }, [isPartner, userId, queryClient, playSound]);

  // Added to the tab title's count with the unread chat messages (lib/tab-title.ts).
  useEffect(() => {
    setTabTitleCount('partner-offers', isPartner ? pendingCount : 0);
    return () => setTabTitleCount('partner-offers', 0);
  }, [isPartner, pendingCount]);
}
