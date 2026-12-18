'use client';

import { useSpecialistOrders } from '@/hooks/useSpecialistOrders';
import { useOrderHistoryStore, selectOpenOrderId } from '@/store/useOrderHistoryStore';
import { User } from '@/types/auth.types';
import { JobsSidebar } from '../order-history/JobsSidebar';
import { SpecialistProfileHeader } from './SpecialistProfileHeader';

interface SpecialistOrdersSidebarProps {
  user: User;
  onOrderOpened: () => void;
  onOpenAuth: () => void;
  /** Opens the pinned Support chat. */
  onOpenSupport: () => void;
  isSupportOpen: boolean;
}

/*
 * The specialist's landing list: only the orders their partner put them on. There is no service catalog, no
 * other clients and no other partners here; the backend sends nothing else, and this list shows nothing else.
 *
 * The list itself is JobsSidebar, shared with the partner's. This says where a specialist's rows come from and
 * which row is open; everything on screen is the same screen.
 */
export function SpecialistOrdersSidebar({ user, onOrderOpened, onOpenAuth, onOpenSupport, isSupportOpen }: SpecialistOrdersSidebarProps) {
  const { data: orders = [], isLoading } = useSpecialistOrders(user.id);
  const openOrderId = useOrderHistoryStore(selectOpenOrderId(user.id));
  const selectOrder = useOrderHistoryStore((state) => state.select);

  return (
    <JobsSidebar
      variant="SPECIALIST"
      user={user}
      orders={orders}
      isLoading={isLoading}
      // With Support open no job row is the open one, so none of them is marked.
      selectedOrderId={isSupportOpen ? null : openOrderId}
      onSelectOrder={(order) => {
        selectOrder(user.id, order.id);
        onOrderOpened();
      }}
      profileSlot={<SpecialistProfileHeader user={user} />}
      onOpenAuth={onOpenAuth}
      onOpenSupport={onOpenSupport}
      isSupportOpen={isSupportOpen}
    />
  );
}
