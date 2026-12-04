'use client';

import { useOrderReassignments } from '@/hooks/useAssignOrder';
import { useOrderPanelStore } from '@/store/useOrderPanelStore';
import { Order, OrderStatus } from '@/types/order.types';

const time = (iso: string) => new Date(iso).toLocaleTimeString('en-GB', { hour: 'numeric', minute: '2-digit' });

/** A running order nobody has reached yet (no "arrived"): its provider can still be changed. */
export const canReassign = (order: Order) =>
  (order.orderStatus === OrderStatus.ACCEPTED || order.orderStatus === OrderStatus.IN_PROGRESS) && !order.arrivedAt && !order.timing?.arrivedAt && !order.completedAt;

/*
 * Admin's order chat, under the header: while the provider has not arrived, "পার্টনার বদলান" gives the order to
 * someone else (the panel asks why, and whether to move it now or offer it). Red when the provider is late. An offer
 * still waiting for the new provider shows here with its end time.
 */
export function OrderReassignBar({ order, adminId }: { order: Order; adminId: string }) {
  const isOpen = canReassign(order);
  const openPanel = useOrderPanelStore((state) => state.open);
  const { data: changes = [] } = useOrderReassignments(adminId, order.id, isOpen);
  if (!isOpen) return null;

  const waiting = changes.find((change) => change.state === 'OFFERED');
  const isLate = Boolean(order.timing?.isLate);
  const lateText = order.timing?.needsReassign ? 'প্রোভাইডার অনেক লেট, এখনো পৌঁছাননি।' : isLate ? 'প্রোভাইডার লেট, এখনো পৌঁছাননি।' : 'প্রোভাইডার এখনো পৌঁছাননি।';

  return (
    <div className={`flex shrink-0 items-center justify-between gap-[12px] border-b border-line px-[16px] py-[8px] ${isLate ? 'bg-[#fdecec]' : 'bg-white'}`}>
      <p className={`min-w-0 text-[13px] font-medium ${isLate ? 'text-[#d64545]' : 'text-muted'}`}>
        {waiting ? `${waiting.to.name}-কে অফার পাঠানো হয়েছে, ${time(waiting.offerExpiresAt!)} পর্যন্ত। গ্রহণ করলে পার্টনার বদল হবে।` : lateText}
      </p>
      <button
        type="button"
        onClick={() => openPanel(order.id, 'adminReassign')}
        className="h-[34px] shrink-0 cursor-pointer rounded-[10px] border border-chip bg-white px-[14px] text-[13px] font-semibold text-ink hover:bg-surface"
      >
        পার্টনার বদলান
      </button>
    </div>
  );
}
