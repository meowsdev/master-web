'use client';

import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { workExamples } from '@/lib/work-examples';
import { SidePanelShell } from '@/components/modals/SidePanelShell';
import { formatTaka } from '@/components/modals/place-order/format-taka';
import { extraChargeService } from '@/services/extra-charge.service';
import { Order } from '@/types/order.types';
import { AmountRow, AmountRowsEditor, EMPTY_AMOUNT_ROW, sumAmountRows, toAmountItems } from '../../order-chat/AmountRowsEditor';

const apiErrorMessage = (error: unknown) => {
  const message = (error as { response?: { data?: { message?: string | string[] } } })?.response?.data?.message;
  return (Array.isArray(message) ? message[0] : message) || 'Could not send the extra charge';
};

/*
 * Extra charge, as a right-hand panel. Nothing changes the order price here: the request goes to the
 * client, and the backend adds it to the total only after they approve.
 */
export function ExtraChargePanel({ order, userId, onClose }: { order: Order; userId: string; onClose: () => void }) {
  const queryClient = useQueryClient();
  const [rows, setRows] = useState<AmountRow[]>([EMPTY_AMOUNT_ROW]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const currentTotal = Number(order.totalPrice || 0);
  const addedTotal = sumAmountRows(rows);

  const submit = async () => {
    const items = toAmountItems(rows);
    if (items.some((item) => item.label.length < 2 || !(item.amount > 0))) {
      toast.error('Give a name and a correct amount for every charge.');
      return;
    }
    setIsSubmitting(true);
    try {
      await extraChargeService.request(order.id, items);
<<<<<<< Updated upstream
      toast.success('অতিরিক্ত চার্জ ক্লায়েন্টের অনুমোদনের জন্য পাঠানো হয়েছে।');
=======
      toast.success('The extra charge was sent for the client to approve.');
>>>>>>> Stashed changes
      queryClient.invalidateQueries({ queryKey: ['extra-charges', userId, order.id] });
      queryClient.invalidateQueries({ queryKey: ['partner-assigned-orders', userId] });
      onClose();
    } catch (error) {
      toast.error(apiErrorMessage(error));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <SidePanelShell title="Extra Charge" onClose={onClose}>
<<<<<<< Updated upstream
      <p className="text-[13px] font-medium text-muted">ক্লায়েন্ট অনুমোদন দিলে মূল বিলের সাথে যোগ হবে।</p>
=======
      <p className="text-[13px] font-medium text-muted">Once the client approves it, it is added to the main bill.</p>
>>>>>>> Stashed changes

      {/* The example fits the work: parts on a Home & Field job, a page or a revision on digital work. */}
      <AmountRowsEditor rows={rows} onChange={setRows} labelPlaceholder={workExamples(order).extraCharge} addLabel="Add another charge" />

      <div className="mt-[20px] rounded-[12px] border border-line bg-surface p-[14px]">
        <div className="flex justify-between text-[13px] font-medium text-muted"><span>Previous bill</span><span>{formatTaka(currentTotal)}</span></div>
        <div className="mt-[6px] flex justify-between text-[13px] font-medium text-muted"><span>Newly added charges</span><span>{formatTaka(addedTotal)}</span></div>
        <div className="mt-[8px] flex justify-between border-t border-line pt-[8px] text-[15px] font-semibold text-ink"><span>New bill in total</span><span>{formatTaka(currentTotal + addedTotal)}</span></div>
      </div>

      <div className="mt-[28px] flex justify-center">
        <button type="button" onClick={submit} disabled={isSubmitting} className="cursor-pointer rounded-[8px] bg-primary px-[20px] py-[8px] text-[14px] font-semibold text-white transition-colors hover:bg-primary/90 disabled:cursor-not-allowed disabled:bg-primary-disabled">
<<<<<<< Updated upstream
          {isSubmitting ? 'পাঠানো হচ্ছে...' : 'ক্লায়েন্টের কাছে পাঠান'}
=======
          {isSubmitting ? 'Sending...' : 'Send to the client'}
>>>>>>> Stashed changes
        </button>
      </div>
    </SidePanelShell>
  );
}
