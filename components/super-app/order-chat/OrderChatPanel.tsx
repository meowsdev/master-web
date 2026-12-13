'use client';

import { OngoingCallBar } from '@/components/call/OngoingCallBar';
import { useOrderReadState } from '@/hooks/useOrderReadState';
import { useCall } from '@/hooks/useCall';
import { Fragment, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Calendar03Icon, Invoice03Icon } from '@hugeicons/core-free-icons';
import { toast } from 'sonner';
import { ordersService } from '@/services/orders.service';
import { Order, OrderStatus } from '@/types/order.types';
import { useOrderChat } from '@/hooks/useOrderChat';
import { useExtraCharges } from '@/hooks/useExtraCharges';
import { TimelineEntry, useOrderTimeline } from '@/hooks/useOrderTimeline';
import { mergeByTime, onlyLoaded, useOrderCardTimes } from '@/hooks/useOrderCardTimes';
import { useOrderInvoice } from '@/hooks/useOrderInvoice';
import { useOrderPanelStore } from '@/store/useOrderPanelStore';
import { AdvancePaymentCard } from './AdvancePaymentCard';
import { AssignmentCard } from './AssignmentCard';
import { ClientOrderPanels } from './ClientOrderPanels';
import { OrderStatusRequestBar } from './OrderStatusRequestBar';
import { CompletionCard } from './CompletionCard';
import { RevisionCard } from './RevisionCard';
import { ClientRatingNote } from './ClientRatingNote';
import { ExtraChargeCard } from './ExtraChargeCard';
import { QuoteCard } from './QuoteCard';
import { OrderTimingCard } from './OrderTimingCard';
import { useScheduleChangeItems } from './ScheduleChangeCard';
import { ScheduleChangeDialog } from './ScheduleChangeDialog';
import { canChangeSchedule, scheduleChangeLabel } from '@/lib/schedule-change';
import { deliveryCardAt, useOrderDelivery } from '@/hooks/useOrderDelivery';
import { useOrderScheduleChange } from '@/hooks/useOrderScheduleChange';
import { MessageBubble } from './MessageBubble';
import { withDaySeparators } from './DaySeparator';
import { ChatHistoryScroll } from './ChatHistoryScroll';
import { OrderChatComposer } from './OrderChatComposer';
import { ReviewCard } from './ReviewCard';
import { OrderDeliveryCard } from './OrderDeliveryCard';
import { OrderDetailCard } from './OrderDetailCard';
import { OrderCompletionCheckBanner, OrderHoldBanner } from './OrderHoldBar';
import { useStatusHistoryItems } from './OrderStatusHistory';

interface OrderChatPanelProps {
  order: Order;
  userId: string;
  onOpenOrders?: () => void;
}

const apiErrorMessage = (error: unknown, fallback: string) => {
  const message = (error as { response?: { data?: { message?: string | string[] } } })?.response?.data?.message;
  return Array.isArray(message) ? message[0] : message || fallback;
};

/*
 * One order's tab: the order card, then the chat between the client and whoever is
 * handling it. Messages carry the order id, so they never mix with General Chat.
 */
export function OrderChatPanel({ order, userId }: OrderChatPanelProps) {
  // Who is in this order's chat and how far each has read it: my own messages show who has seen them.
  const readState = useOrderReadState(order.id);
  // Call button of the message box: group call in an order, 1-to-1 in support (docs/calls.md).
  const { startCall } = useCall();
  const queryClient = useQueryClient();
  const openPanel = useOrderPanelStore((state) => state.open);
  const { messages, draft, setDraft, submit, canSend, sendVoice, isSendingVoice, sendImage, isSendingImage, unread, older } = useOrderChat(order, userId, 'CLIENT');

  const { requests: extraCharges, approve, reject, isAnswering } = useExtraCharges(order.id, userId);

  const timeline = useOrderTimeline(order, messages, extraCharges);
  // + menu: the invoice of the completed job, printable any number of times.
  const invoice = useOrderInvoice(order, userId);
  const cardAt = useOrderCardTimes(order, userId);
<<<<<<< Updated upstream
  // "শিডিউল চেঞ্জ" in the + menu: the client asks for another day / hour; the partner approves it.
=======
  // "Change schedule" in the + menu: the client asks for another day / hour; the partner approves it.
>>>>>>> Stashed changes
  const schedule = useOrderScheduleChange(order, userId);
  // A digital order's delivered links: the card sits at the moment the work was handed over.
  const delivery = useOrderDelivery(order, userId);
  // Each schedule change sits in the chat at its own moment, among the messages.
  const scheduleItems = useScheduleChangeItems(order, userId);
  const [isChangingSchedule, setIsChangingSchedule] = useState(false);
  // Each status change is its own bubble among the messages (owner, 2026-12-08).
  const statusHistory = useStatusHistoryItems(order.id);

  const cancelOrder = useMutation({
    mutationFn: () => ordersService.updateStatus(order.id, OrderStatus.CANCELLED),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['my-orders-drawer', userId] }),
    onError: (error) => toast.error(apiErrorMessage(error, 'This order could not be cancelled')),
  });

  const renderEntry = (entry: TimelineEntry) => {
    switch (entry.kind) {
      case 'order':
        return <OrderDetailCard order={order} onPayNow={() => openPanel(order.id, 'advance')} onCancel={() => cancelOrder.mutate()} isCancelling={cancelOrder.isPending} />;
      case 'assignment':
        return <AssignmentCard order={order} />;
      case 'extraCharge':
        return (
          <ExtraChargeCard
            request={entry.request}
            isAnswering={isAnswering}
            onApprove={() => approve.mutate(entry.request.id)}
            onReject={() => reject.mutate(entry.request.id)}
          />
        );
      case 'advance':
        return <AdvancePaymentCard order={order} index={entry.index} viewer="CLIENT" />;
      case 'completion':
        return <CompletionCard order={order} />;
      case 'review':
        return <ReviewCard order={order} userId={userId} />;
      case 'message':
        return <MessageBubble message={entry.message} isMine={entry.message.senderId === userId} unread={{ isUnread: unread.ids.has(entry.message.id), firstOfCount: entry.message.id === unread.firstId ? unread.count : undefined }} senderPhoto={order.people?.find((person) => person.userId === entry.message.senderId)?.photoUrl ?? null} readState={readState} />;
    }
  };

  // Messages and cards in the order they happened (oldest first); a card's new action brings it back to the bottom.
  const allItems = mergeByTime(
    timeline.map((entry) => ({ key: entry.key, at: entry.at, node: renderEntry(entry) })),
    [
      // Custom order: the partner's price after the visit, with Accept / Reject.
      { key: 'quote', at: cardAt.quote, node: <QuoteCard order={order} userId={userId} viewer="CLIENT" /> },
      // When the partner comes and by when the work is done; requests for more time to accept.
      { key: 'timing', at: cardAt.timing, node: <OrderTimingCard order={order} userId={userId} viewer="CLIENT" /> },
      ...scheduleItems,
      // Completed: what the partner said about the client.
      { key: 'rating', at: cardAt.rating, node: <ClientRatingNote order={order} viewer="CLIENT" /> },
      // 7-day warranty: send it back for revision, or see the one that is running.
      { key: 'revision', at: cardAt.revision, node: <RevisionCard order={order} /> },
      // Digital order: the finished work's link, which the client can open only once they have paid.
      { key: 'delivery', at: deliveryCardAt(delivery.at, cardAt.quote), node: <OrderDeliveryCard order={order} userId={userId} /> },
      ...statusHistory,
    ],
  );
  // Paged history (ChatHistoryScroll): what is older than the loaded messages waits until the reader scrolls up.
  // A day pill before the first thing of each day, the way WhatsApp reads (owner, 2026-12-10).
  const items = withDaySeparators(onlyLoaded(allItems, messages, older.hasMore));
  const lastKey = items.at(-1)?.key;
  const lastMessage = messages.at(-1);

  return (
    <>
      <OrderHoldBanner order={order} />
      {/* The client's own cancel request, while staff have not answered it yet (owner, 2026-12-10). */}
      <OrderStatusRequestBar order={order} isOwnRequest />
      <OrderCompletionCheckBanner order={order} />
      {/* A group call runs in this order and this person is not in it: "Ongoing call · Join now". */}
      <OngoingCallBar scope="ORDER" scopeId={order.id} />
      <ChatHistoryScroll
        className="flex min-h-0 flex-1 flex-col gap-[12px] overflow-y-auto bg-surface p-[16px]"
        firstKey={items[0]?.key}
        lastKey={lastKey}
        lastIsMine={Boolean(lastMessage && lastKey === `message-${lastMessage.id}` && lastMessage.senderId === userId)}
        hasOlder={older.hasMore}
        isLoadingOlder={older.isLoading}
        onLoadOlder={older.load}
      >
        {items.map((item) => <Fragment key={item.key}>{item.node}</Fragment>)}
      </ChatHistoryScroll>

      <ClientOrderPanels order={order} />
      <OrderChatComposer
        draft={draft}
        onDraftChange={setDraft}
        onSubmit={submit}
        canSend={canSend}
        onSendVoice={sendVoice}
        isSendingVoice={isSendingVoice}
        onSendImage={sendImage}
        isSendingImage={isSendingImage}
        isDisabled={order.isChatOpen === false}
<<<<<<< Updated upstream
        disabledHint={order.orderStatus === OrderStatus.PENDING ? 'পার্টনার অর্ডার accept করলে চ্যাট চালু হবে' : undefined}
=======
        disabledHint={order.orderStatus === OrderStatus.PENDING ? 'The chat opens once a partner accepts the order' : undefined}
>>>>>>> Stashed changes
        plusMenu={[
          ...(canChangeSchedule(order)
            ? [{ id: 'schedule', label: scheduleChangeLabel(order), icon: Calendar03Icon, isEnabled: !schedule.pending, onSelect: () => setIsChangingSchedule(true) }]
            : []),
          { id: 'invoice', label: 'Invoice (PDF)', icon: Invoice03Icon, isEnabled: invoice.canGenerate, onSelect: invoice.generate },
        ]}
        onCall={() => void startCall({ scope: 'ORDER', scopeId: order.id })}
      />
      {isChangingSchedule && (
        <ScheduleChangeDialog
          order={order}
          onClose={() => setIsChangingSchedule(false)}
          onConfirm={(date, timeSlot) => schedule.request.mutate({ scheduledDate: date, timeSlot })}
        />
      )}
    </>
  );
}
