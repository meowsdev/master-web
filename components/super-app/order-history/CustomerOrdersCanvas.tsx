'use client';

import { useMyOrders } from '@/hooks/useMyOrders';
import { selectOpenOrderId, useOrderHistoryStore } from '@/store/useOrderHistoryStore';
import { useOrderPanelStore } from '@/store/useOrderPanelStore';
import { ConversationHeader } from '../ConversationHeader';
import { OrderChatPanel } from '../order-chat/OrderChatPanel';
import { OrderStatusBox } from '../order-chat/OrderStatusBox';
import { useOrderDelivery } from '@/hooks/useOrderDelivery';
import { canAskRevisionBeforeAccepting } from '@/lib/revision';
import { OrderPeopleStack } from '../order-chat/OrderPeopleStack';
import { buildOrderTabLabel } from '../order-chat/order-labels';
import { OrderAvatar } from './OrderAvatar';

interface CustomerOrdersCanvasProps {
  userId: string;
  onBackMobile: () => void;
  onOpenOrdersDrawer: () => void;
}

/*
 * Right side of the Orders view: the chosen order's chat with its full history.
 * The header names the order, who handles it and the provider's company, like the Figma chat header.
 */
export function CustomerOrdersCanvas({ userId, onBackMobile, onOpenOrdersDrawer }: CustomerOrdersCanvasProps) {
  const { data: orders = [] } = useMyOrders(userId);
  const openOrderId = useOrderHistoryStore(selectOpenOrderId(userId));
  const openPanel = useOrderPanelStore((state) => state.open);
  const order = orders.find((item) => item.id === openOrderId);
  // Digital work that has arrived: the customer may send it back before accepting it (and paying for it).
  const delivery = useOrderDelivery(order ?? { id: '', serviceKind: undefined }, order ? userId : undefined);

  if (!order) {
    return (
      <div className="flex flex-1 items-center justify-center bg-surface p-[24px] text-center text-[15px] font-medium text-muted">
        Select an order to see its full chat history.
      </div>
    );
  }

  const providerRating = Number(order.provider?.rating);

  return (
    <>
      <ConversationHeader
        picture={<OrderAvatar order={order} sizeClass="size-[36px]" />}
        title={buildOrderTabLabel(order)}
        ratingLabel={providerRating > 0 ? providerRating.toFixed(1) : 'New'}
        backLabel="Back to orders"
        onBack={onBackMobile}
        onOpenTitle={() => openPanel(order.id, 'orderDetails')}
        menuItems={[]}
        // The customer sees the status change (Pending, Active, Complete...) but cannot change it; once the work is
        // complete and the warranty runs, the box opens to send it back for revision.
        trailing={
          <span className="flex min-w-0 items-center gap-[12px]">
            {/* Who is coming: the technician (the partner when there is none); tapping the photo opens their profile. */}
            <OrderPeopleStack order={order} />
            <OrderStatusBox
              order={order}
              isCustomer
              onRequestRevision={() => openPanel(order.id, 'revision')}
              // Digital work delivered but not accepted yet: it can go back for a revision before any payment.
              canAskRevisionNow={canAskRevisionBeforeAccepting(order, delivery.items.length > 0)}
            />
          </span>
        }
      />
      {/* key: a different order starts a fresh timeline and scroll position. */}
      <OrderChatPanel key={order.id} order={order} userId={userId} onOpenOrders={onOpenOrdersDrawer} />
    </>
  );
}
