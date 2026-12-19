'use client';

import { useOrderReassignments } from '@/hooks/useAssignOrder';
import { Order, OrderStatus } from '@/types/order.types';
import { useT } from '@/lib/i18n';

const time = (iso: string) => new Date(iso).toLocaleTimeString('en-GB', { hour: 'numeric', minute: '2-digit' });

/** A running order nobody has reached yet (no "arrived"): its partner can still be changed. */
export const canReassign = (order: Order) =>
  (order.orderStatus === OrderStatus.ACCEPTED || order.orderStatus === OrderStatus.IN_PROGRESS) && !order.arrivedAt && !order.timing?.arrivedAt && !order.completedAt;

/*
 * Admin's order chat, under the header, while the partner has not arrived: a warning when they are late, or the offer
 * still waiting for a new partner with its end time. Information only: "Change the partner" is in the message box's
 * + menu, with every other action. Nothing to say (on time, no offer): not shown.
 */
export function OrderReassignBar({ order, adminId }: { order: Order; adminId: string }) {
  const t = useT();
  const isOpen = canReassign(order);
  const { data: changes = [] } = useOrderReassignments(adminId, order.id, isOpen);
  if (!isOpen) return null;

  const waiting = changes.find((change) => change.state === 'OFFERED');
  const isLate = Boolean(order.timing?.isLate);
  if (!waiting && !isLate) return null;
  const lateText = order.timing?.needsReassign ? t('The partner is very late and has not arrived.') : isLate ? t('The partner is late and has not arrived.') : t('The partner has not arrived yet.');

  return (
    <div className={`flex shrink-0 items-center gap-[12px] border-b border-line px-[16px] py-[8px] ${isLate ? 'bg-[#fdecec]' : 'bg-white'}`}>
      <p className={`min-w-0 text-[13px] font-medium ${isLate ? 'text-[#d64545]' : 'text-muted'}`}>
        {waiting ? `The offer was sent to ${waiting.to.name} until ${time(waiting.offerExpiresAt!)}. If they accept, the partner changes.` : lateText}
      </p>
    </div>
  );
}
