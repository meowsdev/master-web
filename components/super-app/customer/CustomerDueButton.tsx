'use client';

import { useState } from 'react';
import { SidePanelShell } from '@/components/modals/SidePanelShell';
import { formatTaka } from '@/components/modals/place-order/format-taka';
import { useCustomerDue } from '@/hooks/useCustomerDue';
import { Order, OrderStatus } from '@/types/order.types';
import { BkashManualPay } from '../payment/BkashManualPay';

/**
 * Online payment is open once a provider has taken the order and until the bill is settled (the backend says the
 * same). An order marked Complete that still owes is payable too: the admin's status box could complete an order
 * without taking the payment, and that bill had nowhere to be paid — the card only offered "once a provider takes
 * the order", which had already happened. A PENDING order stays unpayable: nobody is on the job yet.
 */
const canPayNow = (order: Order) =>
  order.orderStatus === OrderStatus.ACCEPTED ||
  order.orderStatus === OrderStatus.IN_PROGRESS ||
  order.orderStatus === OrderStatus.COMPLETED;

/*
 * "আমার বকেয়া": what the customer owes on their running orders, the same way a provider sees their due
 * (owner, 2026-12-10). Pay Now in the profile header opens it; each order is paid here by bKash send money
 * (owner, 2026-12-11), or in cash to the provider / technician when the work is done. Nothing shows while nothing is due.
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
              <DueOrderCard key={order.id} order={order} />
            ))}
          </div>
        </SidePanelShell>
      )}
    </>
  );
}

function DueOrderCard({ order }: { order: Order }) {
  const due = Number(order.dueAmount);
  const isPayable = canPayNow(order);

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
        <div className="mt-[10px]">
          <BkashManualPay purpose="ORDER_ADVANCE" orderId={order.id} amount={due} submitLabel={`${formatTaka(due)} পাঠিয়েছি`} />
        </div>
      ) : (
        <p className="mt-[8px] text-[12px] font-medium text-[#b7791f]">একজন প্রোভাইডার অর্ডারটি নেওয়ার পর এখান থেকে পেমেন্ট করা যাবে।</p>
      )}
    </div>
  );
}
