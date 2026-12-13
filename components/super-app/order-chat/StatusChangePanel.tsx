'use client';

import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { SidePanelShell } from '@/components/modals/SidePanelShell';
import { ordersService } from '@/services/orders.service';
import { useStatusChangeStore } from '@/store/useStatusChangeStore';
import { Order, OrderStatus } from '@/types/order.types';
import { CostsQuestion, ClientPaidQuestion, EMPTY_COSTS, EMPTY_PAID, costsPayload, isCostsReady, isPaidReady, paidPayload } from './CloseQuestions';
import { sumAmountRows } from './AmountRowsEditor';
import { HoldFollowUp, HoldFollowUpField } from './HoldFollowUpField';

/** Every role's order list and this order's history; each refreshes after a change. */
const KEYS_TO_REFRESH = ['partner-assigned-orders', 'admin-orders', 'my-orders-drawer'];

const apiErrorMessage = (error: unknown) => {
  const message = (error as { response?: { data?: { message?: string | string[] } } })?.response?.data?.message;
  return (Array.isArray(message) ? message[0] : message) || 'The status could not be changed';
};

/*
 * The status box's form, in the right-hand panel: why the status changes (everyone sees it in the status history)
 * and, on a hold or cancel of a running order, whether the client paid and (cancel with money paid) the parts
 * costs. A partner's / specialist's hold or cancel is sent to an admin as a request; an admin's change is made now.
 */
export function StatusChangePanel({ order, onClose }: { order: Order; onClose: () => void }) {
  const chosen = useStatusChangeStore((state) => state.chosen);
  if (!chosen) return null;
  // A key per option: choosing another one starts an empty form.
  return <StatusChangeForm key={chosen.label} order={order} onClose={onClose} />;
}

function StatusChangeForm({ order, onClose }: { order: Order; onClose: () => void }) {
  const queryClient = useQueryClient();
  const chosen = useStatusChangeStore((state) => state.chosen)!;
  const [reason, setReason] = useState('');
  const [paid, setPaid] = useState(EMPTY_PAID);
  const [costs, setCosts] = useState(EMPTY_COSTS);
  const [followUp, setFollowUp] = useState<HoldFollowUp>(null);

  const isRunning = order.orderStatus === OrderStatus.ACCEPTED || order.orderStatus === OrderStatus.IN_PROGRESS;
  const isCancel = 'status' in chosen.change && chosen.change.status === OrderStatus.CANCELLED;
  // The client is asked why and nothing else; money is settled by whoever approves.
  const asksPaid = !chosen.isClientRequest && isRunning && (isCancel || ('onHold' in chosen.change && chosen.change.onHold));
  const asksCosts = asksPaid && isCancel && paid.paid === true;
  // Holding a running order: when to follow up with the client, required for every role (owner, 2026-12-08).
  const asksFollowUp = isRunning && 'onHold' in chosen.change && chosen.change.onHold === true;
  const isCostsOver = asksCosts && costs.hasCosts === true && sumAmountRows(costs.rows) > Number(paid.amount || 0);
  const isReasonReady = reason.trim().length >= 3;
  const isReady = isReasonReady && (!asksPaid || isPaidReady(paid)) && (!asksCosts || (isCostsReady(costs) && !isCostsOver)) && (!asksFollowUp || followUp !== null);

  const save = useMutation({
    mutationFn: () => {
      const expenses = asksCosts ? costsPayload(costs) : undefined;
      return ordersService.changeStatus(order.id, {
        ...chosen.change,
        reason: reason.trim(),
        ...(asksPaid ? paidPayload(paid) : {}),
        ...(expenses ? { expenses } : {}),
        ...(asksFollowUp && followUp ? { followUp } : {}),
      });
    },
    onSuccess: () => {
      KEYS_TO_REFRESH.forEach((key) => void queryClient.invalidateQueries({ queryKey: [key] }));
      void queryClient.invalidateQueries({ queryKey: ['order-status-log', order.id] });
      void queryClient.invalidateQueries({ queryKey: ['order-status-requests', order.id] });
      void queryClient.invalidateQueries({ queryKey: ['expense-claims'] });
<<<<<<< Updated upstream
      toast.success(chosen.needsApproval ? (chosen.isClientRequest ? 'আপনার অনুরোধ পাঠানো হয়েছে' : 'Admin-এর অনুমোদনের জন্য পাঠানো হয়েছে') : 'Status বদলানো হয়েছে');
=======
      toast.success(chosen.needsApproval ? (chosen.isClientRequest ? 'Your request was sent' : 'Sent for an admin’s approval') : 'The status was changed');
>>>>>>> Stashed changes
      onClose();
    },
    onError: (error) => toast.error(apiErrorMessage(error)),
  });

  const missing = [
<<<<<<< Updated upstream
    !isReasonReady && 'কারণ',
    asksPaid && !isPaidReady(paid) && 'ক্লায়েন্টের টাকা',
    asksCosts && !isCostsReady(costs) && 'বাড়তি খরচ',
    isCostsOver && 'খরচ দেওয়া টাকার বেশি',
    asksFollowUp && !followUp && 'ফলো-আপের সময়',
  ].filter(Boolean);

  return (
    <SidePanelShell title={chosen.isClientRequest ? 'অর্ডার বাতিলের অনুরোধ' : 'Status বদলান'} onClose={onClose}>
=======
    !isReasonReady && 'the reason',
    asksPaid && !isPaidReady(paid) && 'the client’s money',
    asksCosts && !isCostsReady(costs) && 'the extra costs',
    isCostsOver && 'the costs are more than the money paid',
    asksFollowUp && !followUp && 'the follow-up time',
  ].filter(Boolean);

  return (
    <SidePanelShell title={chosen.isClientRequest ? 'Ask to cancel the order' : 'Change the status'} onClose={onClose}>
>>>>>>> Stashed changes
      <p className="text-[15px] font-semibold text-ink">{chosen.label}</p>
      {chosen.warning && <p className="mt-[10px] rounded-[10px] bg-[#fdecec] px-[12px] py-[8px] text-[13px] font-medium text-[#d64545]">{chosen.warning}</p>}
      {chosen.needsApproval && (
        <p className="mt-[10px] rounded-[10px] bg-[#fff4e5] px-[12px] py-[8px] text-[13px] font-medium text-[#b7791f]">
          {chosen.isClientRequest
<<<<<<< Updated upstream
            ? 'আপনার অনুরোধটি আমাদের টিমের কাছে যাবে। তাঁরা অনুমোদন দিলে তবেই অর্ডারটি Cancel হবে; ততক্ষণ অর্ডার আগের মতোই চলবে।'
            : 'এটা Admin-এর কাছে অনুরোধ হিসেবে যাবে। অনুমোদন দিলে তবেই status বদলাবে; ততক্ষণ order আগের মতোই চলবে।'}
        </p>
      )}

      <p className="mt-[20px] text-[14px] font-semibold text-ink">{chosen.isClientRequest ? 'কেন বাতিল করতে চান?' : 'কেন বদলাচ্ছেন?'}</p>
=======
            ? 'Your request goes to our team. The order is cancelled only once they approve it; until then it runs as before.'
            : 'This goes to an admin as a request. The status changes only once it is approved; until then the order runs as before.'}
        </p>
      )}

      <p className="mt-[20px] text-[14px] font-semibold text-ink">{chosen.isClientRequest ? 'Why do you want to cancel?' : 'Why are you changing it?'}</p>
>>>>>>> Stashed changes
      <textarea
        autoFocus
        value={reason}
        onChange={(event) => setReason(event.target.value)}
        maxLength={500}
        rows={4}
        placeholder="Write the reason (everyone will see it)"
        className="mt-[8px] w-full resize-none rounded-[10px] border border-line bg-white p-[12px] text-[14px] font-medium text-ink outline-none placeholder:text-muted focus:border-primary"
      />

      {asksFollowUp && (
        <div className="mt-[16px]">
          <HoldFollowUpField value={followUp} onChange={setFollowUp} />
        </div>
      )}
      {asksPaid && (
        <div className="mt-[16px]">
          <ClientPaidQuestion value={paid} onChange={setPaid} isCancel={isCancel} />
        </div>
      )}
      {asksCosts && (
        <div className="mt-[12px]">
          <CostsQuestion value={costs} onChange={setCosts} maxTotal={Number(paid.amount || 0)} />
        </div>
      )}

      <div className="mt-[24px] flex justify-center gap-[10px]">
        <button type="button" onClick={onClose} className="h-[40px] cursor-pointer rounded-[10px] border border-chip bg-white px-[20px] text-[14px] font-semibold text-ink hover:bg-surface">
          Cancel
        </button>
        <button
          type="button"
          disabled={!isReady || save.isPending}
          onClick={() => save.mutate()}
          className="h-[40px] cursor-pointer rounded-[10px] bg-primary px-[20px] text-[14px] font-semibold text-white hover:bg-primary/90 disabled:cursor-not-allowed disabled:bg-primary-disabled"
        >
          {save.isPending ? 'Saving...' : chosen.needsApproval ? 'Send the request' : 'Confirm'}
        </button>
      </div>
      {missing.length > 0 && <p className="mt-[10px] text-center text-[12px] font-medium text-muted">Still needed: {missing.join(', ')}</p>}
    </SidePanelShell>
  );
}
