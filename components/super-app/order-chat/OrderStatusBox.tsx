'use client';

import { useEffect, useRef, useState } from 'react';
import { HugeiconsIcon } from '@hugeicons/react';
import { ArrowDown01Icon } from '@hugeicons/core-free-icons';
import { useOrderPanelStore } from '@/store/useOrderPanelStore';
import { useStatusChangeStore } from '@/store/useStatusChangeStore';
import { Order, OrderStatus, PaymentStatus } from '@/types/order.types';
import { isHeld, isAwaitingPayment } from '../order-list-filters';
import { isUnassignedHold, isUnservedHold } from '@/lib/follow-up';
import { hasOpenRevision } from '../partner/partner-order-filters';
import { revisionDaysLeft } from '@/lib/revision';
import { useT } from '@/lib/i18n';
import { canHoldOrder, isDeliveredAwaitingAccept } from '@/lib/digital-order';

/*
 * The six order states, as the status box and its history call them, with their dot colours. ACCEPTED (old orders)
 * reads as Active and DISPUTED (old orders) as Hold; neither is written any more.
 */
export const ORDER_STATUS_BOX_LABEL: Record<OrderStatus | 'HOLD' | 'REVISION' | 'UNSERVED' | 'UNASSIGNED' | 'DELIVERED', { text: string; dot: string }> = {
  [OrderStatus.PENDING]: { text: 'Pending', dot: 'bg-[#b7791f]' },
  [OrderStatus.ACCEPTED]: { text: 'Active', dot: 'bg-primary' },
  [OrderStatus.IN_PROGRESS]: { text: 'Active', dot: 'bg-primary' },
  [OrderStatus.COMPLETED]: { text: 'Complete', dot: 'bg-ink' },
  [OrderStatus.CANCELLED]: { text: 'Cancel', dot: 'bg-[#d64545]' },
  [OrderStatus.DISPUTED]: { text: 'Hold', dot: 'bg-[#b7791f]' },
  HOLD: { text: 'Hold', dot: 'bg-[#b7791f]' },
  // Placed where no partner serves the area (lib/follow-up.ts): every role sees Unserved.
  UNSERVED: { text: 'Unserved', dot: 'bg-[#b7791f]' },
  // Staff's order with no partner yet: it stays Unassigned until it is sent to one (owner, 2026-12-10).
  UNASSIGNED: { text: 'Unassigned', dot: 'bg-[#b7791f]' },
  REVISION: { text: 'Revision', dot: 'bg-[#b7791f]' },
  // Digital work handed over and waiting for the client to accept it (lib/digital-order.ts).
  DELIVERED: { text: 'Delivered', dot: 'bg-brand-blue' },
};

/*
 * Where an admin can move the order from the box. Orders only go forward (the backend's order-transitions.ts says the
 * same): nothing goes back to Pending, Cancel and Complete are final, a held order is resumed before it is completed,
 * and a revision is neither cancelled nor completed here (the partner finishes it with Revision Done). A pending
 * order becomes Active only when a partner takes it (Accept, or staff sending it to one), never from the box.
 */
function adminMoves(order: Order, isOrderHeld: boolean, isInRevision: boolean): OrderStatus[] {
  if (order.orderStatus === OrderStatus.PENDING) return [OrderStatus.CANCELLED];
  const isRunning = order.orderStatus === OrderStatus.ACCEPTED || order.orderStatus === OrderStatus.IN_PROGRESS;
  if (!isRunning || isInRevision) return [];
  // A custom order whose price the client has not accepted has nothing to bill: it cannot be completed.
  if (isOrderHeld || order.isPricePending) return [OrderStatus.CANCELLED];
  return [OrderStatus.COMPLETED, OrderStatus.CANCELLED];
}

interface StatusOption {
  key: string;
  label: string;
  /** Dot colour of what it leads to. */
  dot: string;
  /** A new status, or hold / resume, or the Work Complete panel (it takes the payment). */
  change: { status: OrderStatus } | { onHold: boolean } | 'complete' | 'revision';
  isEnabled?: boolean;
  /** Shown before confirming: what this change cannot undo. */
  warning?: string;
  /** A partner's / specialist's hold or cancel: it is sent to an admin, nothing changes until approved. */
  needsApproval?: boolean;
}

interface OrderStatusBoxProps {
  order: Order;
  /** Admin (canChangeOrderStatus): any status at any time. */
  canSetAnyStatus?: boolean;
  /** The order's partner or specialist: hold / resume, cancel, and complete through Work Complete. */
  isWorker?: boolean;
  /** Admins and managers (canHoldOrders): hold / resume. */
  canHold?: boolean;
  /** Worker: open the Work Complete panel, and whether it can be done now (in progress, paid online, priced...). */
  onComplete?: () => void;
  canComplete?: boolean;
  completeLabel?: string;
  /**
   * The client, or an admin who may: send a completed order back for revision while the 7-day warranty runs
   * (opens the revision form). For the client this is the box's only entry, so it is clickable only then.
   */
  onRequestRevision?: () => void;
  /**
   * Digital work that has been delivered but not accepted yet: "Send for revision" without waiting for the order to
   * be completed (owner, 2026-12-12). The backend checks the same thing.
   */
  canAskRevisionNow?: boolean;
  /**
   * The client of this order: they may ask to cancel it, from the moment it is placed until it is finished
   * (owner, 2026-12-10). Staff approve; nothing changes until they do.
   */
  isClient?: boolean;
}

/*
 * The box in an order's header (where the ⋮ menu was), the same on every role's order screen. It always shows the
 * running status, or Hold. Who may change it opens a list: an admin every status, the order's partner and specialist
 * Hold / Resume, Cancel and Complete (which opens Work Complete, so the payment is taken as before), managers Hold /
 * Resume. Every change asks why, and the reason is saved in the order's status history. Everyone else only sees it.
 * A partner's or specialist's Hold and Cancel are requests: they wait for an admin (one at a time), Resume is at once.
 * The client's own Cancel is a request too (owner, 2026-12-10): staff approve it before the order is cancelled.
 * The form (why, did the client pay, parts costs) opens in the right-hand panel (StatusChangePanel), not here.
 */
export function OrderStatusBox({ order, canSetAnyStatus = false, isWorker = false, canHold = false, onComplete, canComplete = false, completeLabel = 'Complete', onRequestRevision, canAskRevisionNow = false, isClient = false }: OrderStatusBoxProps) {
  const t = useT();
  const boxRef = useRef<HTMLDivElement>(null);
  const [isOpen, setIsOpen] = useState(false);
  const openPanel = useOrderPanelStore((state) => state.open);
  const chooseChange = useStatusChangeStore((state) => state.choose);

  const isOrderHeld = isHeld(order);
  const isRunning = order.orderStatus === OrderStatus.ACCEPTED || order.orderStatus === OrderStatus.IN_PROGRESS;
  const isInRevision = hasOpenRevision(order);
  const current =
    ORDER_STATUS_BOX_LABEL[
      isUnservedHold(order)
        ? 'UNSERVED'
        : isUnassignedHold(order)
          ? 'UNASSIGNED'
          : isOrderHeld
            ? 'HOLD'
            : isInRevision
              ? 'REVISION'
              : isDeliveredAwaitingAccept(order)
                ? 'DELIVERED'
                : // Complete means the money is settled: still owing, it reads Active here too, as in its row.
                  isAwaitingPayment(order)
                  ? OrderStatus.IN_PROGRESS
                  : order.orderStatus
    ];
  const isPaid = order.paymentStatus !== PaymentStatus.UNPAID;
  // The order's partner / specialist ask an admin to hold or cancel; staff with the right do it themselves.
  const asksAdmin = isWorker && !canHold && !canSetAnyStatus;
  const hasWaitingRequest = Boolean(order.statusRequests?.length);

  const options: StatusOption[] = [];
  // Digital work with an agreed price is never paused: Complete or Cancel, nothing in between.
  if (isRunning && (canHold || isWorker || canSetAnyStatus) && (isOrderHeld || canHoldOrder(order))) {
    options.push(
      isOrderHeld
        ? { key: 'resume', label: 'Resume', dot: ORDER_STATUS_BOX_LABEL[order.orderStatus].dot, change: { onHold: false } }
        : {
            key: 'hold',
            label: asksAdmin ? t('Hold (needs an admin’s approval)') : t('Hold'),
            dot: ORDER_STATUS_BOX_LABEL.HOLD.dot,
            change: { onHold: true },
            needsApproval: asksAdmin,
            isEnabled: !(asksAdmin && hasWaitingRequest),
          },
    );
  }
  if (canSetAnyStatus) {
    for (const status of adminMoves(order, isOrderHeld, isInRevision)) {
      /*
       * Staff finish the work through the Work Complete panel, exactly as the partner does (owner, 2026-12-13):
       * the bill, the tip and the job's costs are asked for there. A bare "Complete" status change left nothing
       * to put the costs in, so they had to be added to the order after it had already closed.
       */
      if (status === OrderStatus.COMPLETED && onComplete) {
        options.push({ key: 'complete', label: completeLabel, dot: ORDER_STATUS_BOX_LABEL.COMPLETED.dot, change: 'complete', isEnabled: canComplete });
        continue;
      }
      let warning: string | undefined;
      if (status === OrderStatus.COMPLETED) warning = t('The partner’s commission is taken, but the client’s payment is not collected here. Nothing can be changed after Complete.');
      if (status === OrderStatus.CANCELLED) warning = t('After Cancel the order cannot move to any other status.');
      if (status === OrderStatus.CANCELLED && isPaid) warning = t('The client has paid; cancelling does not refund it on its own.');
      options.push({ key: status, label: ORDER_STATUS_BOX_LABEL[status].text, dot: ORDER_STATUS_BOX_LABEL[status].dot, change: { status }, warning });
    }
  } else if (isWorker && isRunning) {
    // A revision is not cancelled: it is finished with Revision Done.
    if (!isInRevision) options.push({
      key: 'CANCELLED',
      label: 'Cancel (needs an admin’s approval)',
      dot: ORDER_STATUS_BOX_LABEL.CANCELLED.dot,
      change: { status: OrderStatus.CANCELLED },
      needsApproval: true,
      isEnabled: !hasWaitingRequest,
    });
    if (onComplete) options.push({ key: 'complete', label: completeLabel, dot: ORDER_STATUS_BOX_LABEL.COMPLETED.dot, change: 'complete', isEnabled: canComplete });
  }

  /*
   * The client's own cancel request (owner, 2026-12-10): while the order is still open — placed and waiting for a
   * partner, or running — and not in a revision. One at a time, like the worker's.
   */
  if (isClient && !canSetAnyStatus && !isInRevision && (isRunning || order.orderStatus === OrderStatus.PENDING)) {
    options.push({
      key: 'client-cancel',
      label: 'Ask to cancel the order',
      dot: ORDER_STATUS_BOX_LABEL.CANCELLED.dot,
      change: { status: OrderStatus.CANCELLED },
      needsApproval: true,
      isEnabled: !hasWaitingRequest,
      warning: isPaid ? t('You have paid; a cancellation does not refund it on its own, the team will contact you.') : undefined,
    });
  }

  // Completed and still under warranty: Revision, for whoever may ask for it.
  const warrantyDaysLeft = revisionDaysLeft(order);
  if (onRequestRevision && (warrantyDaysLeft !== null || canAskRevisionNow)) {
    options.push({
      key: 'revision',
      label: warrantyDaysLeft !== null ? `${t('Send for revision')} (${warrantyDaysLeft.toLocaleString('en-GB')} ${t('days left')})` : t('Send for revision'),
      dot: ORDER_STATUS_BOX_LABEL.REVISION.dot,
      change: 'revision',
    });
  }

  useEffect(() => {
    if (!isOpen) return;
    const closeOnOutsideClick = (event: MouseEvent) => {
      if (!boxRef.current?.contains(event.target as Node)) setIsOpen(false);
    };
    document.addEventListener('mousedown', closeOnOutsideClick);
    return () => document.removeEventListener('mousedown', closeOnOutsideClick);
  }, [isOpen]);

  const close = () => setIsOpen(false);

  const pill = (
    <>
      <span className={`size-[8px] shrink-0 rounded-full ${current.dot}`} />
      <span className="truncate">{t(current.text)}</span>
    </>
  );
  const pillClass = 'flex h-[36px] max-w-[160px] shrink-0 items-center gap-[8px] rounded-[10px] border border-chip bg-white px-[12px] text-[13px] font-semibold text-ink';

  if (options.length === 0) {
    return (
      <div className={pillClass} aria-label={`${t('Order status')}: ${t(current.text)}`}>
        {pill}
      </div>
    );
  }

  return (
    <div ref={boxRef} className="relative shrink-0">
      <button type="button" onClick={() => (isOpen ? close() : setIsOpen(true))} aria-expanded={isOpen} aria-label={`${t('Order status')}: ${t(current.text)}. ${t('Change it')}`} className={`${pillClass} cursor-pointer transition-colors hover:bg-surface`}>
        {pill}
        <HugeiconsIcon icon={ArrowDown01Icon} size={16} strokeWidth={2} className="shrink-0" />
      </button>

      {isOpen && (
        <div className="absolute right-0 top-[44px] z-30 w-[280px] rounded-[12px] border border-line bg-white p-[6px] shadow-lg">
          {(
            <div role="menu">
              {options.map((option) => (
                <button
                  key={option.key}
                  type="button"
                  role="menuitem"
                  disabled={option.isEnabled === false}
                  onClick={() => {
                    if (option.change === 'complete' || option.change === 'revision') {
                      close();
                      if (option.change === 'complete') onComplete?.();
                      else onRequestRevision?.();
                      return;
                    }
                    // The form opens on the right, where there is room for the reason, the payment and the costs.
                    close();
                    const isClientRequest = option.key === 'client-cancel';
                    chooseChange({
                      change: option.change,
                      label: isClientRequest ? t(option.label) : `${t(current.text)} → ${t(option.label)}`,
                      warning: option.warning,
                      needsApproval: Boolean(option.needsApproval),
                      isClientRequest,
                    });
                    openPanel(order.id, 'statusChange');
                  }}
                  className="flex w-full cursor-pointer items-center gap-[10px] rounded-[8px] px-[10px] py-[10px] text-left text-[14px] font-semibold text-ink hover:bg-surface disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent"
                >
                  <span className={`size-[8px] shrink-0 rounded-full ${option.dot}`} />
                  {t(option.label)}
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
