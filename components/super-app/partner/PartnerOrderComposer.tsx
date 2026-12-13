'use client';

import { useCall } from '@/hooks/useCall';
import { useEffect, useRef, useState } from 'react';
import { HugeiconsIcon, IconSvgElement } from '@hugeicons/react';
import { Calendar03Icon, Invoice01Icon, Invoice03Icon, Link01Icon, Location01Icon, PlusSignIcon, UserAdd01Icon, Wallet01Icon } from '@hugeicons/core-free-icons';
import { isRunningHold } from '@/lib/follow-up';
import { scheduleChangeLabel } from '@/lib/schedule-change';
import { FollowUpPicker } from '../admin/FollowUpPicker';
import { awaitsArrival, mustArriveBeforePricing } from '@/lib/order-countdown';
import { Order, OrderStatus } from '@/types/order.types';
import { openRevision } from '@/lib/revision';
import { waitingCompletion } from '@/lib/completion-review';
import { OrderChatComposer } from '../order-chat/OrderChatComposer';
import { RecordedVoice } from '@/hooks/useVoiceRecorder';
import { OrderPanelKind } from '@/store/useOrderPanelStore';
import { isQuotationOrder } from './panels/SendQuotePanel';
import { isDigitalOrder } from '@/hooks/useOrderDelivery';
import { isDeliverable } from '../order-chat/OrderDeliveryCard';

interface PartnerOrderComposerProps {
  order: Order;
  draft: string;
  onDraftChange: (text: string) => void;
  onSubmit: () => void;
  canSend: boolean;
  /** Sends a recorded voice message (OrderChatComposer's mic). */
  onSendVoice?: (voice: RecordedVoice) => void;
  isSendingVoice?: boolean;
  /** Sends a photo with its caption (OrderChatComposer's attach). */
  onSendImage?: (file: File, caption: string) => void;
  isSendingImage?: boolean;
  onChooseAction: (action: OrderPanelKind) => void;
  /** Only the partner picks which specialist works an order; a specialist does not see "Assign Worker". */
  canAssignWorker?: boolean;
  /** The completed job's invoice: shown in the + menu when given, enabled once the order is completed. */
  invoice?: { canGenerate: boolean; generate: () => void };
  /** "I have arrived, start the work" in the + menu (same action as the timing card's button). */
  arrival?: { canMark: boolean; isPending: boolean; mark: () => void };
<<<<<<< Updated upstream
  /** "শিডিউল চেঞ্জ": opens the day / hour picker; the client approves the new time (owner, 2026-12-10). */
=======
  /** "Change schedule": opens the day / hour picker; the client approves the new time (owner, 2026-12-10). */
>>>>>>> Stashed changes
  schedule?: { canChange: boolean; isWaiting: boolean; change: () => void };
}

/*
 * Work Complete (Revision Done in a revision): only while the job is in progress, priced, and not waiting for an
 * online payment. It now lives in the order's status box; its panel takes the payment as before.
 */
export function workCompleteState(order: Order): { label: string; isEnabled: boolean } {
  /*
   * Waiting for a payment of ৳0 is not a real wait: the client paid the whole bill in advance, so nothing can
   * ever arrive (a manual bKash payment is at least ৳1) and the order would sit on "Waiting for payment..." for
   * ever. The backend completes such an order on Work Complete instead, so the button stays live here.
   */
  const nothingLeftToPay = Number(order.dueAmount ?? 0) <= 0;
  const isWaitingForOnlinePayment =
    order.paymentAndTip?.paymentMode === 'ONLINE' && order.orderStatus !== OrderStatus.COMPLETED && !nothingLeftToPay;
  const isInRevision = Boolean(openRevision(order));
  // A cash Work Complete already sent: it waits for an admin's approval.
  const isWaitingForApproval = Boolean(waitingCompletion(order));
  return {
    // A job with no agreed price cannot be finished (the backend refuses it too): the box says why, instead of a
    // greyed "Work Complete" with no reason (owner, 2026-12-10).
    label: isWaitingForOnlinePayment
      ? 'Waiting for payment...'
      : isWaitingForApproval
        ? 'Waiting for approval...'
        : isInRevision
          ? 'Revision Done'
          : order.isPricePending
            ? 'Set the price first'
            : 'Work Complete',
    isEnabled: order.orderStatus === OrderStatus.IN_PROGRESS && !isWaitingForOnlinePayment && !isWaitingForApproval && !order.isPricePending && !order.isOnHold,
  };
}

interface PlusAction {
  /** A panel to open, or 'invoice' (prints) / 'arrived' (marks arrival) / 'followUp' (its picker) straight away. */
  id: OrderPanelKind | 'invoice' | 'arrived' | 'followUp' | 'schedule';
  label: string;
  icon: IconSvgElement;
  isEnabled: boolean;
}

/*
 * The partner's message box: the shared box of every role (attach, type, voice, call / send) plus the + menu with
 * the job actions. The menu only asks; the backend decides what
 * is allowed (status flow, who may act, price limits). Entries that do not fit the order's status are greyed.
 */
export function PartnerOrderComposer({ order, draft, onDraftChange, onSubmit, canSend, onSendVoice, isSendingVoice, onSendImage, isSendingImage, onChooseAction, canAssignWorker = true, invoice, arrival, schedule }: PartnerOrderComposerProps) {
  // Call button of the message box: group call in an order, 1-to-1 in support (docs/calls.md).
  const { startCall } = useCall();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isMovingFollowUp, setIsMovingFollowUp] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isMenuOpen) return;
    const closeOnOutsideClick = (event: MouseEvent) => {
      if (!menuRef.current?.contains(event.target as Node)) setIsMenuOpen(false);
    };
    document.addEventListener('mousedown', closeOnOutsideClick);
    return () => document.removeEventListener('mousedown', closeOnOutsideClick);
  }, [isMenuOpen]);

  const isRunning = order.orderStatus === OrderStatus.ACCEPTED || order.orderStatus === OrderStatus.IN_PROGRESS;
  const isInProgress = order.orderStatus === OrderStatus.IN_PROGRESS;
  const isWaitingForOnlinePayment = order.paymentAndTip?.paymentMode === 'ONLINE' && order.orderStatus !== OrderStatus.COMPLETED;
  // A client's custom order has no price yet: the partner sends one after the visit, and the job cannot be
  // completed until the client accepts it.
  const isPricePending = Boolean(order.isPricePending);
  // A timed order is priced after the visit: "I have arrived" first (the backend refuses a price before it, too).
  const mustArriveFirst = mustArriveBeforePricing(order);
  const priceLabel = isQuotationOrder(order) ? 'Quotation edit' : 'Set the price';
  const actions: PlusAction[] = [
    // "Arrived, work started": while the order waits for the partner (greyed until 12 hours before the slot).
<<<<<<< Updated upstream
    ...(arrival && awaitsArrival(order) ? [{ id: 'arrived' as const, label: 'পৌঁছেছি, কাজ শুরু', icon: Location01Icon, isEnabled: arrival.canMark && !arrival.isPending }] : []),
=======
    ...(arrival && awaitsArrival(order) ? [{ id: 'arrived' as const, label: 'I have arrived, start the work', icon: Location01Icon, isEnabled: arrival.canMark && !arrival.isPending }] : []),
>>>>>>> Stashed changes
    // A quotation order (the + button's Quotation) is edited here: raise or lower its price after talking it over.
    ...(isPricePending
      ? [{ id: 'quote' as const, label: priceLabel, icon: Invoice01Icon, isEnabled: isRunning && !mustArriveFirst }]
      : []),
    // A digital order's finished work: in the + menu as well, so it is there when the chat card has scrolled away
    // (owner, 2026-12-12). The card and this panel are the same delivery.
    ...(isDigitalOrder(order) && isDeliverable(order)
      ? [{ id: 'delivery' as const, label: 'Send the work link', icon: Link01Icon, isEnabled: true }]
      : []),
    // The visit day / hour: the client approves the new time (3 hours unanswered and it stands).
    ...(schedule?.canChange ? [{ id: 'schedule' as const, label: scheduleChangeLabel(order), icon: Calendar03Icon, isEnabled: !schedule.isWaiting }] : []),
    // On hold: move the follow-up with the client (owner, 2026-12-08); it is theirs to keep.
<<<<<<< Updated upstream
    ...(isRunningHold(order) ? [{ id: 'followUp' as const, label: 'ফলো-আপের সময় বদলান', icon: Calendar03Icon, isEnabled: true }] : []),
=======
    ...(isRunningHold(order) ? [{ id: 'followUp' as const, label: 'Change the follow-up time', icon: Calendar03Icon, isEnabled: true }] : []),
>>>>>>> Stashed changes
    ...(canAssignWorker ? [{ id: 'assign' as const, label: 'Assign Worker', icon: UserAdd01Icon, isEnabled: isRunning }] : []),
    { id: 'extraCharge', label: 'Extra Charge', icon: Wallet01Icon, isEnabled: isInProgress && !isWaitingForOnlinePayment },
    // After the job: parts bought and other costs, for the admin to review (the backend refuses a second claim).
    // Off while a revision is open: parts found then are billed to the client as an Extra Charge.
    // The completed job's invoice (built from the order; nothing is saved), any number of times.
    ...(invoice ? [{ id: 'invoice' as const, label: 'Invoice (PDF)', icon: Invoice03Icon, isEnabled: invoice.canGenerate }] : []),
  ];

  return (
    <>
    <OrderChatComposer
      draft={draft}
      onDraftChange={onDraftChange}
      onSubmit={onSubmit}
      canSend={canSend}
      onSendVoice={onSendVoice}
      isSendingVoice={isSendingVoice}
      onSendImage={onSendImage}
      isSendingImage={isSendingImage}
      isDisabled={order.isChatOpen === false}
      disabledHint={order.orderStatus === OrderStatus.PENDING ? 'The chat opens once you accept the order' : undefined}
      hasOwnPlusMenu
      onCall={() => void startCall({ scope: 'ORDER', scopeId: order.id })}
      actions={
        <div ref={menuRef} className="relative shrink-0">
          <button
            type="button"
            onClick={() => setIsMenuOpen((isOpen) => !isOpen)}
            aria-label="Order actions"
            aria-expanded={isMenuOpen}
            className="plus-outline flex size-[40px] cursor-pointer items-center justify-center rounded-full transition-transform hover:scale-105"
          >
            <HugeiconsIcon icon={PlusSignIcon} size={20} strokeWidth={2} />
          </button>

          {isMenuOpen && (
            <div role="menu" className="absolute bottom-[48px] right-0 z-30 w-[220px] rounded-[12px] border border-line bg-white p-[6px] shadow-lg">
              {actions.map((action) => (
                <button
                  key={action.id}
                  type="button"
                  role="menuitem"
                  disabled={!action.isEnabled}
                  onClick={() => {
                    setIsMenuOpen(false);
                    if (action.id === 'invoice') invoice?.generate();
                    else if (action.id === 'arrived') arrival?.mark();
                    else if (action.id === 'followUp') setIsMovingFollowUp(true);
                    else if (action.id === 'schedule') schedule?.change();
                    else onChooseAction(action.id);
                  }}
                  className="flex w-full cursor-pointer items-center gap-[10px] rounded-[8px] px-[10px] py-[10px] text-left text-[14px] font-semibold text-ink hover:bg-surface disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent"
                >
                  <HugeiconsIcon icon={action.icon} size={18} />
                  {action.label}
                </button>
              ))}
            </div>
          )}
        </div>
      }
    />
    {isMovingFollowUp && <FollowUpPicker order={order} onClose={() => setIsMovingFollowUp(false)} />}
    </>
  );
}
