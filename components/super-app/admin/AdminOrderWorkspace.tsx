'use client';

import { OngoingCallBar } from '@/components/call/OngoingCallBar';
import { useCall } from '@/hooks/useCall';
import { Fragment } from 'react';
import { HugeiconsIcon } from '@hugeicons/react';
import { Invoice02Icon, Invoice03Icon } from '@hugeicons/core-free-icons';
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
import { OrderStatusHistory } from '../order-chat/OrderStatusHistory';
import { OrderStatusRequestBar } from '../order-chat/OrderStatusRequestBar';
import { StatusRequestReviewPanel } from '../order-chat/StatusRequestReviewPanel';
import { StatusChangePanel } from '../order-chat/StatusChangePanel';
import { ExpenseClaimPanel } from '../order-chat/ExpenseClaimPanel';
import { ConversationHeader } from '../ConversationHeader';
import { OrderReassignBar } from './OrderReassignBar';
import { OrderCounselorBar } from './OrderCounselorBar';
import { AdvancePaymentCard } from '../order-chat/AdvancePaymentCard';
import { ExtraChargeCard } from '../order-chat/ExtraChargeCard';
import { MessageBubble } from '../order-chat/MessageBubble';
import { ChatHistoryScroll } from '../order-chat/ChatHistoryScroll';
import { OrderChatComposer } from '../order-chat/OrderChatComposer';
import { CustomerRatingNote } from '../order-chat/CustomerRatingNote';
import { RevisionCard } from '../order-chat/RevisionCard';
import { RevisionRequestPanel } from '../order-chat/RevisionRequestPanel';
import { ExpenseClaimsCard } from '../order-chat/ExpenseClaimsCard';
import { ExpenseReviewPanel } from '../order-chat/ExpenseReviewPanel';
import { ReceivedReviewCard } from '../order-chat/ReceivedReviewCard';
import { QuoteCard } from '../order-chat/QuoteCard';
import { OrderTimingCard } from '../order-chat/OrderTimingCard';
import { SendQuotePanel, isQuotationOrder } from '../provider/panels/SendQuotePanel';
import { CustomerAvatar } from '../provider/CustomerAvatar';
import { ProviderOrderInfoCard } from '../provider/ProviderOrderInfoCard';
import { ProviderPaymentNote } from '../provider/ProviderPaymentNote';
import { providerOrderTitle } from '../provider/provider-order-filters';

/*
 * One order for the admin: full info of both sides, everything that happened (extra charges, advances,
 * payment, review) and the live chat, which the admin can read and write into. Nothing here changes the
 * order itself; only messages are sent.
 */
export function AdminOrderWorkspace({ order, userId, onBack }: { order: Order; userId: string; onBack: () => void }) {
  // Call button of the message box: group call in an order, 1-to-1 in support (docs/calls.md).
  const { startCall } = useCall();
  const { messages, draft, setDraft, submit, canSend, sendVoice, isSendingVoice, sendImage, isSendingImage, unread, older } = useOrderChat(order, userId, 'ADMIN');
  const { requests: extraCharges } = useExtraCharges(order.id, userId);
  const timeline = useOrderTimeline(order, messages, extraCharges);
  // + menu: the invoice of the completed job (read-only, nothing is saved).
  const invoice = useOrderInvoice(order, userId);
  const openPanel = useOrderPanelStore((state) => state.open);
  // Who the customer, provider and technician are, and everything else about the order, on the right.
  const details = useOrderDetailsPanel(order.id);
  // Nobody has taken it yet: staff who may assign can send it to a provider.
  const isWaitingForProvider = order.orderStatus === OrderStatus.PENDING;
  const { canAssignOrders, canSendToRevision, canHoldOrders, canChangeOrderStatus, canIssueQuotations } = useStaffPermissions();
  // A quotation order (the + button's Quotation) still waiting for the customer: once a provider has taken it (the
  // chat is open, so it has been talked over), an admin can edit its price like the provider.
  const canEditQuotation =
    canIssueQuotations &&
    isQuotationOrder(order) &&
    Boolean(order.isPricePending) &&
    (order.orderStatus === OrderStatus.ACCEPTED || order.orderStatus === OrderStatus.IN_PROGRESS);
  const panelKind = useOrderPanelStore((state) => state.kind);
  const panelOrderId = useOrderPanelStore((state) => state.orderId);
  const closePanel = useOrderPanelStore((state) => state.close);
  const cardAt = useOrderCardTimes(order, userId, { withExpenses: true, withStatusRequests: true });

  const renderEntry = (entry: TimelineEntry) => {
    switch (entry.kind) {
      case 'order':
        return <ProviderOrderInfoCard order={order} showParties />;
      case 'extraCharge':
        return <ExtraChargeCard request={entry.request} viewer="PROVIDER" isAnswering={false} onApprove={() => {}} onReject={() => {}} />;
      case 'advance':
        return <AdvancePaymentCard order={order} index={entry.index} viewer="PROVIDER" />;
      case 'completion':
        return <ProviderPaymentNote order={order} viewer="ADMIN" />;
      case 'review':
        return <ReceivedReviewCard order={order} viewer="ADMIN" />;
      case 'message':
        return <MessageBubble message={entry.message} isMine={entry.message.senderId === userId} unread={{ isUnread: unread.ids.has(entry.message.id), firstOfCount: entry.message.id === unread.firstId ? unread.count : undefined }} />;
      default:
        return null;
    }
  };

  // Messages and cards in the order they happened (oldest first); a card's new action brings it back to the bottom.
  const allItems = mergeByTime(
    timeline.map((entry) => ({ key: entry.key, at: entry.at, node: renderEntry(entry) })),
    [
      // A custom order's price, or a quotation order's quotation, and the customer's answer.
      { key: 'quote', at: cardAt.quote, node: <QuoteCard order={order} userId={userId} viewer="ADMIN" /> },
      // Deadlines and lateness; admins and managers decide "did not come" reports and may answer time requests.
      { key: 'timing', at: cardAt.timing, node: <OrderTimingCard order={order} userId={userId} viewer="ADMIN" canResolveDispute={canHoldOrders} /> },
      // Completed: the provider's rating of the customer.
      { key: 'rating', at: cardAt.rating, node: <CustomerRatingNote order={order} viewer="ADMIN" /> },
      // 7-day warranty: staff who may (admin) can send it back for revision.
      { key: 'revision', at: cardAt.revision, node: <RevisionCard order={order} /> },
      // The provider's job costs; an admin reviews and approves them.
      { key: 'expenses', at: cardAt.expenses, node: <ExpenseClaimsCard order={order} userId={userId} viewer="ADMIN" /> },
      { key: 'status-history', at: cardAt.statusHistory, node: <OrderStatusHistory orderId={order.id} showRequests /> },
    ],
  );
  // Paged history (ChatHistoryScroll): what is older than the loaded messages waits until the reader scrolls up.
  const items = onlyLoaded(allItems, messages, older.hasMore);
  const lastKey = items.at(-1)?.key;
  const lastMessage = messages.at(-1);

  return (
    <>
      <ConversationHeader
        picture={<CustomerAvatar order={order} sizeClass="size-[36px]" />}
        title={providerOrderTitle(order)}
        ratingLabel={order.isAccepted && Number(order.provider?.rating) > 0 ? Number(order.provider?.rating).toFixed(1) : 'New'}
        backLabel="Back to orders"
        onBack={onBack}
        onOpenTitle={details.open}
        menuItems={[]}
        // Admin: any status; managers: hold / resume; other staff only see the status.
        trailing={
          <OrderStatusBox
            order={order}
            canSetAnyStatus={canChangeOrderStatus}
            canHold={canHoldOrders}
            // Within the 7-day warranty, staff who may send it back for revision (admin) find it here too.
            onRequestRevision={canSendToRevision ? () => openPanel(order.id, 'revision') : undefined}
          />
        }
      />
      <OrderCounselorBar order={order} userId={userId} />
      <OrderHoldBanner order={order} />
      {/* A provider's / technician's Hold or Cancel: an admin approves or rejects it here. */}
      <OrderStatusRequestBar order={order} canAnswer={canChangeOrderStatus} />

      {/* Running, nobody arrived yet (often late): give the order to another provider; the old one is removed. */}
      {canAssignOrders && <OrderReassignBar order={order} adminId={userId} />}

      {isWaitingForProvider && (
        <div className="flex shrink-0 items-center justify-between gap-[12px] border-b border-line bg-[#fff4e5] px-[16px] py-[8px]">
          <p className="min-w-0 text-[13px] font-medium text-[#b7791f]">
            <span className="font-semibold">{order.needsAttention ? 'Needs a provider' : 'Waiting for a provider'}</span>
            {order.offerCount ? ` · offered to ${order.offerCount} so far` : ''}
          </p>
          {canAssignOrders && (
          <button
            type="button"
            onClick={() => openPanel(order.id, 'adminAssign')}
            className="h-[34px] shrink-0 cursor-pointer rounded-[10px] bg-primary px-[14px] text-[13px] font-semibold text-white hover:bg-primary/90"
          >
            Send to a provider
          </button>
          )}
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
        plusMenu={[{ id: 'invoice', label: 'Invoice (PDF)', icon: Invoice03Icon, isEnabled: invoice.canGenerate, onSelect: invoice.generate }]}
        onCall={() => void startCall({ scope: 'ORDER', scopeId: order.id })}
        actions={
          canEditQuotation ? (
            <button
              type="button"
              onClick={() => openPanel(order.id, 'quote')}
              aria-label="Quotation edit"
              title="Quotation edit: দাম বাড়ান বা কমান"
              className="btn-raised flex size-[40px] shrink-0 cursor-pointer items-center justify-center rounded-full bg-primary text-white transition-transform hover:scale-105"
            >
              <HugeiconsIcon icon={Invoice02Icon} size={20} strokeWidth={1.8} />
            </button>
          ) : undefined
        }
      />
      {details.isOpen && <OrderDetailsPanel order={order} viewer="ADMIN" onClose={details.close} />}
      {panelKind === 'revision' && panelOrderId === order.id && <RevisionRequestPanel order={order} onClose={closePanel} />}
      {panelKind === 'expenseReview' && panelOrderId === order.id && <ExpenseReviewPanel order={order} userId={userId} onClose={closePanel} />}
      {panelKind === 'statusRequestReview' && panelOrderId === order.id && <StatusRequestReviewPanel order={order} onClose={closePanel} />}
      {panelKind === 'statusChange' && panelOrderId === order.id && <StatusChangePanel order={order} onClose={closePanel} />}
      {panelKind === 'expenseClaim' && panelOrderId === order.id && <ExpenseClaimPanel order={order} userId={userId} viewer="ADMIN" onClose={closePanel} />}
      {panelKind === 'quote' && panelOrderId === order.id && canEditQuotation && <SendQuotePanel order={order} userId={userId} onClose={closePanel} />}
    </>
  );
}
