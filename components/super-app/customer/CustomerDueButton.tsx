'use client';

import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { SidePanelShell } from '@/components/modals/SidePanelShell';
import { formatTaka } from '@/components/modals/place-order/format-taka';
import { useCustomerDue } from '@/hooks/useCustomerDue';
import { OnlinePaymentMethod, orderCompletionService } from '@/services/order-completion.service';
import { Order, OrderStatus } from '@/types/order.types';
import { PaymentMethodPicker } from '../order-chat/PaymentMethodPicker';

const apiErrorMessage = (error: unknown) => {
  const message = (error as { response?: { data?: { message?: string | string[] } } })?.response?.data?.message;
  return (Array.isArray(message) ? message[0] : message) || 'পেমেন্ট সম্পন্ন হয়নি।';
};

/** Online payment is open once a provider has taken the order and until it is settled (the backend says the same). */
const canPayNow = (order: Order) => order.orderStatus === OrderStatus.ACCEPTED || order.orderStatus === OrderStatus.IN_PROGRESS;

/*
 * "আমার বকেয়া": what the customer owes on their running orders, the same way a provider sees their due
 * (owner, 2026-12-10). Pay Now in the profile header opens it; each order is paid here online, or in cash to the
 * provider / technician when the work is done. Nothing shows while nothing is due.
 */
export function CustomerDueButton({ userId }: { userId: string }) {
  const { dueAmount, orders, isLoaded } = useCustomerDue(userId);
  const [isOpen, setIsOpen] = useState(false);

  if (!isLoaded || dueAmount <= 0) return null;
  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        title={`বকেয়া ${formatTaka(dueAmount)}`}
        className="btn-solid-ink shrink-0 cursor-pointer rounded-[10px] bg-ink px-[14px] py-[10px] text-[14px] font-semibold text-white"
      >
        Pay Now
      </button>

      {isOpen && (
        <SidePanelShell title="আমার বকেয়া" onClose={() => setIsOpen(false)}>
          <div className="mb-[12px] rounded-[14px] border border-line bg-white p-[16px]">
            <p className="text-[13px] font-semibold text-muted">বকেয়া (Due)</p>
            <p className="text-[26px] font-semibold tracking-[-0.5px] text-[#d64545]">{formatTaka(dueAmount)}</p>
            <p className="text-[12px] font-medium leading-relaxed text-muted">
              {orders.length} টি অর্ডারের টাকা বাকি আছে। এখানে অনলাইনে দিতে পারেন, অথবা কাজ শেষে যিনি কাজ করেছেন তাঁকে ক্যাশ দিতে পারেন।
            </p>
          </div>

          <div className="flex flex-col gap-[10px] pb-[24px]">
            {orders.map((order) => (
              <DueOrderCard key={order.id} order={order} userId={userId} />
            ))}
          </div>
        </SidePanelShell>
      )}
    </>
  );
}

function DueOrderCard({ order, userId }: { order: Order; userId: string }) {
  const queryClient = useQueryClient();
  const [method, setMethod] = useState<OnlinePaymentMethod | null>(null);
  const due = Number(order.dueAmount);
  const isPayable = canPayNow(order);

  const pay = useMutation({
    mutationFn: () => orderCompletionService.payAdvance(order.id, due, method!),
    onSuccess: () => {
      toast.success(`${formatTaka(due)} পেমেন্ট হয়েছে।`);
      setMethod(null);
      void queryClient.invalidateQueries({ queryKey: ['my-orders-drawer', userId] });
    },
    onError: (error) => toast.error(apiErrorMessage(error)),
  });

  return (
    <div className="rounded-[14px] border border-line bg-white p-[14px]">
      <div className="flex items-start justify-between gap-[8px]">
        <span className="flex min-w-0 flex-col">
          <span className="truncate text-[14px] font-semibold text-ink">#{order.referenceCode}</span>
          <span className="truncate text-[12px] font-medium text-muted">{order.service?.name ?? 'সার্ভিস'}</span>
        </span>
        <span className="shrink-0 text-[15px] font-semibold text-ink">{formatTaka(due)}</span>
      </div>

      {isPayable ? (
        <>
          <div className="mt-[10px]">
            <PaymentMethodPicker selected={method} onSelect={setMethod} />
          </div>
          <button
            type="button"
            disabled={!method || pay.isPending}
            onClick={() => pay.mutate()}
            className="btn-solid-ink mt-[10px] h-[40px] w-full cursor-pointer rounded-[10px] bg-ink text-[14px] font-semibold text-white disabled:cursor-not-allowed disabled:opacity-40"
          >
            {pay.isPending ? 'Processing...' : `Pay ${formatTaka(due)}`}
          </button>
        </>
      ) : (
        <p className="mt-[8px] text-[12px] font-medium text-[#b7791f]">একজন প্রোভাইডার অর্ডারটি নেওয়ার পর এখান থেকে পেমেন্ট করা যাবে।</p>
      )}
    </div>
  );
}
