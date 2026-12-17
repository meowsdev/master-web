'use client';

import { OngoingCallBar } from '@/components/call/OngoingCallBar';
import { useOrderReadState } from '@/hooks/useOrderReadState';
import { useCall } from '@/hooks/useCall';
import { Fragment, useState } from 'react';
import { Calendar03Icon, Invoice02Icon, Invoice03Icon, Link01Icon, SentIcon, UserArrowLeftRightIcon, UserSwitchIcon } from '@hugeicons/core-free-icons';
import { isRunningHold, isUnassignedHold } from '@/lib/follow-up';
import { OrderDeliveryCard } from '../order-chat/OrderDeliveryCard';
import { FollowUpCountdown } from '../order-chat/FollowUpCountdown';
import { FollowUpPicker } from './FollowUpPicker';
import { useOrderCounselors } from '@/hooks/useOrderCounselors';
import { useExtraCharges } from '@/hooks/useExtraCharges';
import { useOrderDetailsPanel } from '@/hooks/useOrderDetailsPanel';
import { OrderDetailsPanel } from '../order-chat/OrderDetailsPanel';
import { useOrderChat } from '@/hooks/useOrderChat';
import { TimelineEntry, useOrderTimeline } from '@/hooks/useOrderTimeline';
import { mergeByTime, onlyLoaded, useOrderCardTimes } from '@/hooks/useOrderCardTimes';
import { useOrderInvoice } from '@/hooks/useOrderInvoice';
import { useStaffPermissions } from '@/hooks/useStaffPermissions';
import { useOrderPanelStore } from '@/store/useOrderPanelStore';
import { Order, OrderStatus } from '@/types/order.types';
import { OrderHoldBanner } from '../order-chat/OrderHoldBar';
import { OrderStatusBox } from '../order-chat/OrderStatusBox';
import { useStatusHistoryItems } from '../order-chat/OrderStatusHistory';
import { OrderStatusRequestBar } from '../order-chat/OrderStatusRequestBar';
import { StatusRequestReviewPanel } from '../order-chat/StatusRequestReviewPanel';
import { StatusChangePanel } from '../order-chat/StatusChangePanel';
import { ExpenseClaimPanel } from '../order-chat/ExpenseClaimPanel';
import { WorkCompletePanel } from '../order-chat/WorkCompletePanel';
import { workCompleteState } from '../partner/PartnerOrderComposer';
import { ConversationHeader } from '../ConversationHeader';
import { OrderReassignBar, canReassign } from './OrderReassignBar';
import { OrderPeopleStack } from '../order-chat/OrderPeopleStack';
import { AdvancePaymentCard } from '../order-chat/AdvancePaymentCard';
import { PaymentAttemptCard } from '../order-chat/PaymentAttemptCard';
import { ExtraChargeCard } from '../order-chat/ExtraChargeCard';
import { MessageBubble } from '../order-chat/MessageBubble';
import { withDaySeparators } from '../order-chat/DaySeparator';
import { ChatHistoryScroll } from '../order-chat/ChatHistoryScroll';
import { OrderChatComposer } from '../order-chat/OrderChatComposer';
import { ClientRatingNote } from '../order-chat/ClientRatingNote';
import { RevisionCard } from '../order-chat/RevisionCard';
import { RevisionRequestPanel } from '../order-chat/RevisionRequestPanel';
import { ExpenseClaimsCard } from '../order-chat/ExpenseClaimsCard';
import { ExpenseReviewPanel } from '../order-chat/ExpenseReviewPanel';
import { ReceivedReviewCard } from '../order-chat/ReceivedReviewCard';
import { QuoteCard } from '../order-chat/QuoteCard';
import { OrderTimingCard } from '../order-chat/OrderTimingCard';
import { useScheduleChangeItems } from '../order-chat/ScheduleChangeCard';
import { ScheduleChangeDialog } from '../order-chat/ScheduleChangeDialog';
import { canChangeSchedule, scheduleChangeLabel } from '@/lib/schedule-change';
import { canAskRevisionBeforeAccepting } from '@/lib/revision';
import { deliveryCardAt, isDigitalOrder, useOrderDelivery } from '@/hooks/useOrderDelivery';
import { OrderCountdown } from '../order-chat/OrderCountdown';
import { useOrderScheduleChange } from '@/hooks/useOrderScheduleChange';
import { SendQuotePanel, isQuotationOrder } from '../partner/panels/SendQuotePanel';
import { SendDeliveryPanel } from '../partner/panels/SendDeliveryPanel';
import { isDeliverable } from '../order-chat/OrderDeliveryCard';
import { ClientAvatar } from '../partner/ClientAvatar';
import { PartnerOrderInfoCard } from '../partner/PartnerOrderInfoCard';
import { PartnerPaymentNote } from '../partner/PartnerPaymentNote';
import { partnerOrderTitle } from '../partner/partner-order-filters';

/*
 * One order for the admin: full info of both sides, everything that happened (extra charges, advances,
 * payment, review) and the live chat, which the admin can read and write into. Nothing here changes the
 * order itself; only messages are sent.
 */
export function AdminOrderWorkspace({ order, userId, onBack }: { order: Order; userId: string; onBack: () => void }) {
  // Who is in this order's chat and how far each has read it: my own messages show who has seen them.
  const readState = useOrderReadState(order.id);
  // Call button of the message box: group call in an order, 1-to-1 in support (docs/calls.md).
  const { startCall } = useCall();
  const { messages, draft, setDraft, submit, canSend, sendVoice, isSendingVoice, sendImage, isSendingImage, unread, older } = useOrderChat(order, userId, 'ADMIN');
  const { requests: extraCharges } = useExtraCharges(order.id, userId);
  const timeline = useOrderTimeline(order, messages, extraCharges);
  // + menu: the invoice of the completed job (read-only, nothing is saved).
  const invoice = useOrderInvoice(order, userId);
  const openPanel = useOrderPanelStore((state) => state.open);
  // Who the client, partner and specialist are, and everything else about the order, on the right.
  const details = useOrderDetailsPanel(order.id);
  // Nobody has taken it yet: staff who may assign can send it to a partner.
  const isWaitingForPartner = order.orderStatus === OrderStatus.PENDING;
  // An Unassigned order on hold: staff follow up with the client at a set time, which they may move.
  const isUnassigned = isUnassignedHold(order);
  const [isMovingFollowUp, setIsMovingFollowUp] = useState(false);
  const [isChangingSchedule, setIsChangingSchedule] = useState(false);
  const { canAssignOrders, canSendToRevision, canHoldOrders, canChangeOrderStatus, canIssueQuotations, canHandoverOrders } = useStaffPermissions();
  // The same label and the same "can it be done now" the partner's box uses, so both sides read alike.
  const workComplete = workCompleteState(order);
  // Its follow-up may be moved: an Unassigned order by staff who assign, a running hold by staff who may hold.
  const canMoveFollowUp = (canAssignOrders && isUnassigned) || (canHoldOrders && isRunningHold(order));
  const { data: counselors = [] } = useOrderCounselors(userId);
  // A quotation order (the + button's Quotation) still waiting for the client: once a partner has taken it (the
  // chat is open, so it has been talked over), an admin can edit its price like the partner.
  const canEditQuotation =
    canIssueQuotations &&
    isQuotationOrder(order) &&
    Boolean(order.isPricePending) &&
    (order.orderStatus === OrderStatus.ACCEPTED || order.orderStatus === OrderStatus.IN_PROGRESS);
  const panelKind = useOrderPanelStore((state) => state.kind);
  const panelOrderId = useOrderPanelStore((state) => state.orderId);
  const closePanel = useOrderPanelStore((state) => state.close);
  const cardAt = useOrderCardTimes(order, userId, { withExpenses: true, withStatusRequests: true });
  // Staff's "Change schedule": their change is the order's new visit time at once.
  const schedule = useOrderScheduleChange(order, userId);
  // A digital order's delivered links: the card sits at the moment the work was handed over.
  const delivery = useOrderDelivery(order, userId);
  const scheduleItems = useScheduleChangeItems(order, userId);
  // Each status change is its own bubble among the messages (owner, 2026-12-08).
  const statusHistory = useStatusHistoryItems(order.id, true);

  const renderEntry = (entry: TimelineEntry) => {
    switch (entry.kind) {
      case 'order':
        return <PartnerOrderInfoCard order={order} showParties />;
      case 'extraCharge':
        return <ExtraChargeCard request={entry.request} viewer="PARTNER" isAnswering={false} onApprove={() => {}} onReject={() => {}} />;
      case 'advance':
        return <AdvancePaymentCard order={order} index={entry.index} viewer="PARTNER" />;
      case 'paymentAttempt':
        return <PaymentAttemptCard order={order} index={entry.index} />;
      case 'completion':
        return <PartnerPaymentNote order={order} viewer="ADMIN" />;
      case 'review':
        return <ReceivedReviewCard order={order} viewer="ADMIN" />;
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
      // A custom order's price, or a quotation order's quotation, and the client's answer.
      { key: 'quote', at: cardAt.quote, node: <QuoteCard order={order} userId={userId} viewer="ADMIN" /> },
      // Deadlines and lateness; admins and managers decide "did not come" reports and may answer time requests.
      { key: 'timing', at: cardAt.timing, node: <OrderTimingCard order={order} userId={userId} viewer="ADMIN" canResolveDispute={canHoldOrders} /> },
      ...scheduleItems,
      // Completed: the partner's rating of the client.
      { key: 'rating', at: cardAt.rating, node: <ClientRatingNote order={order} viewer="ADMIN" /> },
      // 7-day warranty: staff who may (admin) can send it back for revision.
      { key: 'revision', at: cardAt.revision, node: <RevisionCard order={order} /> },
      // The partner's job costs; an admin reviews and approves them.
      { key: 'expenses', at: cardAt.expenses, node: <ExpenseClaimsCard order={order} userId={userId} viewer="ADMIN" /> },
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
      <ConversationHeader
        picture={<ClientAvatar order={order} sizeClass="size-[36px]" />}
        title={partnerOrderTitle(order)}
        ratingLabel={order.isAccepted && Number(order.partner?.rating) > 0 ? Number(order.partner?.rating).toFixed(1) : 'New'}
        backLabel="Back to orders"
        onBack={onBack}
        onOpenTitle={details.open}
        menuItems={[]}
        // Admin: any status; managers: hold / resume; other staff only see the status.
        trailing={
          <span className="flex min-w-0 items-center gap-[16px]">
            {/* Who is on this order: the counselor by name and photo, the rest as small photos (each opens a profile). */}
            <OrderPeopleStack order={order} />
            {/* A digital order's delivery deadline, to the second; how late once the day has passed. */}
            {isDigitalOrder(order) && <OrderCountdown order={order} variant="header" />}
            {/* A held order's follow-up with the client (Unassigned or a running hold), counting down on its day only. */}
            <FollowUpCountdown order={order} variant="header" />
            <OrderStatusBox
              order={order}
              canSetAnyStatus={canChangeOrderStatus}
              canHold={canHoldOrders}
              // Within the 7-day warranty, staff who may send it back for revision (admin) find it here too.
              onRequestRevision={canSendToRevision ? () => openPanel(order.id, 'revision') : undefined}
              // Staff complete the work with the same form the partner uses, so the costs are asked for here
              // and never after the order has closed (owner, 2026-12-13).
              onComplete={canChangeOrderStatus ? () => openPanel(order.id, 'complete') : undefined}
              canComplete={workComplete.isEnabled}
              completeLabel={workComplete.label}
              // Digital work delivered but not accepted yet: it can go back for a revision before any payment.
              canAskRevisionNow={canSendToRevision && canAskRevisionBeforeAccepting(order, delivery.items.length > 0)}
            />
          </span>
        }
      />
      <OrderHoldBanner order={order} />
      {/* A partner's / specialist's Hold or Cancel: an admin approves or rejects it here. */}
      <OrderStatusRequestBar order={order} canAnswer={canChangeOrderStatus} />

      {/* Running, nobody arrived yet: a late warning or a waiting offer (changing the partner itself is in the + menu). */}
      {canAssignOrders && <OrderReassignBar order={order} adminId={userId} />}

      {/* A Hold order says so in its hold banner; it waits for staff to send it to a partner (+ menu). */}
      {isWaitingForPartner && !order.isOnHold && (
        <div className="flex shrink-0 items-center justify-between gap-[12px] border-b border-line bg-[#fff4e5] px-[16px] py-[8px]">
          <p className="min-w-0 text-[13px] font-medium text-[#b7791f]">
            <span className="font-semibold">{order.needsAttention ? 'Needs a partner' : 'Waiting for a partner'}</span>
            {order.offerCount ? ` · offered to ${order.offerCount} so far` : ''}
          </p>
        </div>
      )}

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
        // Every staff action on the order lives in this + (owner, 2026-12-07): only what this person may do is listed.
        plusMenu={[
          ...(canEditQuotation ? [{ id: 'quote', label: 'Quotation edit', icon: Invoice02Icon, isEnabled: true, onSelect: () => openPanel(order.id, 'quote') }] : []),
          ...(canAssignOrders && isWaitingForPartner ? [{ id: 'assign', label: 'Send to a partner', icon: SentIcon, isEnabled: true, onSelect: () => openPanel(order.id, 'adminAssign') }] : []),
          // A digital order's delivery link: staff send it too, and the + keeps it reachable (owner, 2026-12-12).
          ...(delivery.isDigital && delivery.canAdd && isDeliverable(order) ? [{ id: 'delivery', label: 'Send the work link', icon: Link01Icon, isEnabled: true, onSelect: () => openPanel(order.id, 'delivery') }] : []),
          ...(canMoveFollowUp ? [{ id: 'follow-up', label: 'Change the follow-up time', icon: Calendar03Icon, isEnabled: true, onSelect: () => setIsMovingFollowUp(true) }] : []),
          // Staff change the visit day / hour straight away, and answer either side's request (owner, 2026-12-10).
          ...(canChangeSchedule(order) ? [{ id: 'schedule', label: scheduleChangeLabel(order), icon: Calendar03Icon, isEnabled: !schedule.pending, onSelect: () => setIsChangingSchedule(true) }] : []),
          ...(canAssignOrders && canReassign(order) ? [{ id: 'reassign', label: 'Change the partner', icon: UserSwitchIcon, isEnabled: true, onSelect: () => openPanel(order.id, 'adminReassign') }] : []),
          ...(canHandoverOrders && counselors.length > 0 ? [{ id: 'handover', label: 'Hand over to a counselor', icon: UserArrowLeftRightIcon, isEnabled: true, onSelect: () => openPanel(order.id, 'counselorHandover') }] : []),
          { id: 'invoice', label: 'Invoice (PDF)', icon: Invoice03Icon, isEnabled: invoice.canGenerate, onSelect: invoice.generate },
        ]}
        onCall={() => void startCall({ scope: 'ORDER', scopeId: order.id })}
      />
      {details.isOpen && <OrderDetailsPanel order={order} viewer="ADMIN" onClose={details.close} />}
      {isMovingFollowUp && canMoveFollowUp && <FollowUpPicker order={order} onClose={() => setIsMovingFollowUp(false)} />}
      {isChangingSchedule && (
        <ScheduleChangeDialog
          order={order}
          onClose={() => setIsChangingSchedule(false)}
          onConfirm={(date, timeSlot) => schedule.request.mutate({ scheduledDate: date, timeSlot })}
        />
      )}
      {panelKind === 'revision' && panelOrderId === order.id && <RevisionRequestPanel order={order} onClose={closePanel} />}
      {panelKind === 'expenseReview' && panelOrderId === order.id && <ExpenseReviewPanel order={order} userId={userId} onClose={closePanel} />}
      {panelKind === 'statusRequestReview' && panelOrderId === order.id && <StatusRequestReviewPanel order={order} onClose={closePanel} />}
      {panelKind === 'statusChange' && panelOrderId === order.id && <StatusChangePanel order={order} onClose={closePanel} />}
      {panelKind === 'expenseClaim' && panelOrderId === order.id && <ExpenseClaimPanel order={order} userId={userId} viewer="ADMIN" onClose={closePanel} />}
      {panelKind === 'complete' && panelOrderId === order.id && canChangeOrderStatus && <WorkCompletePanel order={order} userId={userId} onClose={closePanel} isStaff />}
      {panelKind === 'quote' && panelOrderId === order.id && canEditQuotation && <SendQuotePanel order={order} userId={userId} onClose={closePanel} />}
      {panelKind === 'delivery' && panelOrderId === order.id && <SendDeliveryPanel order={order} userId={userId} onClose={closePanel} />}
    </>
  );
}
