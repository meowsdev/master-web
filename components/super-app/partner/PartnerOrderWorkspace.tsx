'use client';

import { OngoingCallBar } from '@/components/call/OngoingCallBar';
import { useOrderReadState } from '@/hooks/useOrderReadState';
import { Fragment, useState } from 'react';
import { useExtraCharges } from '@/hooks/useExtraCharges';
import { useOrderInvoice } from '@/hooks/useOrderInvoice';
import { useOrderChat } from '@/hooks/useOrderChat';
import { TimelineEntry, useOrderTimeline } from '@/hooks/useOrderTimeline';
import { mergeByTime, onlyLoaded, useOrderCardTimes } from '@/hooks/useOrderCardTimes';
import { useOrderTiming } from '@/hooks/useOrderTiming';
import { Order, OrderStatus } from '@/types/order.types';
import { ConversationHeader } from '../ConversationHeader';
import { OrderPeopleStack } from '../order-chat/OrderPeopleStack';
import { AdvancePaymentCard } from '../order-chat/AdvancePaymentCard';
import { PaymentAttemptCard } from '../order-chat/PaymentAttemptCard';
import { ExtraChargeCard } from '../order-chat/ExtraChargeCard';
import { MessageBubble } from '../order-chat/MessageBubble';
import { withDaySeparators } from '../order-chat/DaySeparator';
import { ChatHistoryScroll } from '../order-chat/ChatHistoryScroll';
import { ReceivedReviewCard } from '../order-chat/ReceivedReviewCard';
import { ClientAvatar } from './ClientAvatar';
import { ClientRatingCard } from './ClientRatingCard';
import { PartnerOrderComposer, workCompleteState } from './PartnerOrderComposer';
import { OrderDeliveryCard } from '../order-chat/OrderDeliveryCard';
import { QuoteCard } from '../order-chat/QuoteCard';
import { OrderTimingCard } from '../order-chat/OrderTimingCard';
import { useScheduleChangeItems } from '../order-chat/ScheduleChangeCard';
import { ScheduleChangeDialog } from '../order-chat/ScheduleChangeDialog';
import { canChangeSchedule } from '@/lib/schedule-change';
import { deliveryCardAt, useOrderDelivery } from '@/hooks/useOrderDelivery';
import { useOrderScheduleChange } from '@/hooks/useOrderScheduleChange';
import { OrderCountdown } from '../order-chat/OrderCountdown';
import { PartnerOrderPanels } from './PartnerOrderPanels';
import { useOrderPanelStore } from '@/store/useOrderPanelStore';
import { PartnerPendingActions } from './PartnerPendingActions';
import { PartnerOrderInfoCard } from './PartnerOrderInfoCard';
import { OrderHoldBanner } from '../order-chat/OrderHoldBar';
import { OrderStatusBox } from '../order-chat/OrderStatusBox';
import { FollowUpCountdown } from '../order-chat/FollowUpCountdown';
import { useStatusHistoryItems } from '../order-chat/OrderStatusHistory';
import { OrderStatusRequestBar } from '../order-chat/OrderStatusRequestBar';
import { PartnerPaymentNote } from './PartnerPaymentNote';
import { partnerOrderTitle } from './partner-order-filters';
import { RevisionCard } from '../order-chat/RevisionCard';
import { ExpenseClaimsCard } from '../order-chat/ExpenseClaimsCard';

interface PartnerOrderWorkspaceProps {
  order: Order;
  userId: string;
  onBack: () => void;
  onUpdateStatus: (status: OrderStatus) => Promise<void>;
  isUpdatingStatus: boolean;
  /** Kept for callers; the voice / video items left with the ⋮ menu (the owner chose the status box instead). */
  onStartCall?: (type: 'voice' | 'video') => void;
  /** A specialist works the order too, but cannot assign workers or rate the client. */
  viewer?: 'PARTNER' | 'SPECIALIST';
}

/*
 * One order for the partner: its full info, the extra charges and payment so far, and the live chat
 * with the client, all on one timeline (oldest first). Accept / Decline sit on the order card; assign, extra charge and finish are in the + menu of the message box.
 */
export function PartnerOrderWorkspace({ order, userId, onBack, onUpdateStatus, isUpdatingStatus, viewer = 'PARTNER' }: PartnerOrderWorkspaceProps) {
  // Who is in this order's chat and how far each has read it: my own messages show who has seen them.
  const readState = useOrderReadState(order.id);
  const isPartnerViewer = viewer === 'PARTNER';
  const { messages, draft, setDraft, submit, canSend, sendVoice, isSendingVoice, sendImage, isSendingImage, unread, older } = useOrderChat(order, userId, 'PARTNER');
  const { requests: extraCharges } = useExtraCharges(order.id, userId);
  const timeline = useOrderTimeline(order, messages, extraCharges);
  // + menu: the invoice of the completed job.
  const invoice = useOrderInvoice(order, userId);
  const openPanel = useOrderPanelStore((state) => state.open);
  // The status box: the order's partner and specialist hold / resume, cancel, and complete (through Work Complete).
  const workComplete = workCompleteState(order);
  // "I have arrived, start the work" from the + menu (the timing card has the same button).
  const { markArrived } = useOrderTiming(order, userId);
  const cardAt = useOrderCardTimes(order, userId, { withExpenses: true, withStatusRequests: true });
  // "Change schedule" in the + menu: the new day / hour waits for the client's approval.
  const schedule = useOrderScheduleChange(order, userId);
  // A digital order's delivered links: the card sits at the moment the work was handed over.
  const delivery = useOrderDelivery(order, userId);
  const scheduleItems = useScheduleChangeItems(order, userId);
  const [isChangingSchedule, setIsChangingSchedule] = useState(false);
  // Each status change is its own bubble among the messages (owner, 2026-12-08).
  const statusHistory = useStatusHistoryItems(order.id, true);

  const renderEntry = (entry: TimelineEntry) => {
    switch (entry.kind) {
      case 'order':
        return <PartnerOrderInfoCard order={order} actions={<PartnerPendingActions order={order} userId={userId} onUpdateStatus={onUpdateStatus} isUpdatingStatus={isUpdatingStatus} />} />;
      case 'extraCharge':
        return <ExtraChargeCard request={entry.request} viewer="PARTNER" isAnswering={false} onApprove={() => {}} onReject={() => {}} />;
      case 'advance':
        return <AdvancePaymentCard order={order} index={entry.index} viewer="PARTNER" />;
      case 'paymentAttempt':
        return <PaymentAttemptCard order={order} index={entry.index} />;
      case 'completion':
        return <PartnerPaymentNote order={order} />;
      case 'review':
        // The client's review, read-only (it arrives only once published: blind reviews).
        return <ReceivedReviewCard order={order} viewer="PARTNER" />;
      case 'message':
        return <MessageBubble message={entry.message} isMine={entry.message.senderId === userId} unread={{ isUnread: unread.ids.has(entry.message.id), firstOfCount: entry.message.id === unread.firstId ? unread.count : undefined }} senderPhoto={order.people?.find((person) => person.userId === entry.message.senderId)?.photoUrl ?? null} readState={readState} />;
      default:
        return null;
    }
  };

  // Messages and cards in the order they happened (oldest first); a card's new action brings it back to the bottom.
  const allItems = mergeByTime(
    timeline.map((entry) => ({ key: entry.key, at: entry.at, node: renderEntry(entry) })),
    [
      // Completed: the partner or specialist rates the client (whoever rates first, once per order).
      { key: 'rating', at: cardAt.rating, node: <ClientRatingCard order={order} userId={userId} /> },
      { key: 'quote', at: cardAt.quote, node: <QuoteCard order={order} userId={userId} viewer="PARTNER" /> },
      // Partner or specialist: "arrived, work started", the deadlines, and asking for more time.
      { key: 'timing', at: cardAt.timing, node: <OrderTimingCard order={order} userId={userId} viewer="PARTNER" /> },
      ...scheduleItems,
      // 7-day warranty: what the client sent back. Finished with "Revision Done" in the + menu.
      { key: 'revision', at: cardAt.revision, node: <RevisionCard order={order} /> },
      // After the job: parts / costs for the admin to review (commission is then taken on total - costs).
      { key: 'expenses', at: cardAt.expenses, node: <ExpenseClaimsCard order={order} userId={userId} viewer={viewer} /> },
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
      {/* A container: whether the countdown fits in the header depends on the chat's own width (narrow on a phone,
          a tablet, or a laptop with the details panel open beside it), not on the screen's. */}
      <div className="@container shrink-0">
      <ConversationHeader
        picture={<ClientAvatar order={order} sizeClass="size-[36px]" />}
        title={partnerOrderTitle(order)}
        ratingLabel="New"
        backLabel="Back to orders"
        onBack={onBack}
        onOpenTitle={() => openPanel(order.id, 'orderDetails')}
        menuItems={[]}
        trailing={
          <div className="flex shrink-0 items-center gap-[8px]">
            {/* Who is on this order: the one they work with by name and photo, the rest as small photos. */}
            <OrderPeopleStack order={order} />
            {/* Time left to go / to arrive / of the work, to the second; how late once past. A narrow chat: the strip below. */}
            <span className="@max-[720px]:hidden">
              <OrderCountdown order={order} variant="header" />
            </span>
            {/* On hold: their follow-up with the client, counting down on its day (owner, 2026-12-08). */}
            <FollowUpCountdown order={order} variant="header" />
            <OrderStatusBox
              order={order}
              isWorker
              onComplete={() => openPanel(order.id, 'complete')}
              canComplete={workComplete.isEnabled}
              completeLabel={workComplete.label}
            />
          </div>
        }
      />
      {/* A chat too narrow for both (phones, tablets, a laptop with a panel open): the countdown gets its own strip
          under the header, so the name and status keep their room. */}
      <div className="flex items-center border-b border-line bg-white px-[16px] py-[6px] empty:hidden @min-[720px]:hidden">
        <OrderCountdown order={order} variant="header" />
      </div>
      </div>
      <OrderHoldBanner order={order} />
      {/* Their own Hold / Cancel request, waiting for an admin. */}
      <OrderStatusRequestBar order={order} />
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

      <PartnerOrderComposer order={order} draft={draft} onDraftChange={setDraft} onSubmit={submit} canSend={canSend} onSendVoice={sendVoice} isSendingVoice={isSendingVoice} onSendImage={sendImage} isSendingImage={isSendingImage} onChooseAction={(kind) => openPanel(order.id, kind)} canAssignWorker={isPartnerViewer} invoice={invoice} arrival={{ canMark: Boolean(order.timing?.canMarkArrived), isPending: markArrived.isPending, mark: () => markArrived.mutate() }} schedule={{ canChange: canChangeSchedule(order), isWaiting: Boolean(schedule.pending), change: () => setIsChangingSchedule(true) }} />
      <PartnerOrderPanels order={order} userId={userId} viewer={viewer} />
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
