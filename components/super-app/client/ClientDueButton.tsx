'use client';

import { useState } from 'react';
import { SidePanelShell } from '@/components/modals/SidePanelShell';
import { formatTaka } from '@/components/modals/place-order/format-taka';
import { useClientDue } from '@/hooks/useClientDue';
import { Order, OrderStatus } from '@/types/order.types';
import { BkashManualPay } from '../payment/BkashManualPay';

/**
 * Online payment is open once a partner has taken the order and until the bill is settled (the backend says the
 * same). An order marked Complete that still owes is payable too: the admin's status box could complete an order
 * without taking the payment, and that bill had nowhere to be paid — the card only offered "once a partner takes
 * the order", which had already happened. A PENDING order stays unpayable: nobody is on the job yet.
 */
const canPayNow = (order: Order) =>
  order.orderStatus === OrderStatus.ACCEPTED ||
  order.orderStatus === OrderStatus.IN_PROGRESS ||
  order.orderStatus === OrderStatus.COMPLETED;

/*
<<<<<<< Updated upstream
 * "আমার বকেয়া": what the client owes on their running orders, the same way a partner sees their due
=======
 * "What I owe": what the client owes on their running orders, the same way a partner sees their due
>>>>>>> Stashed changes
 * (owner, 2026-12-10). Pay Now in the profile header opens it; each order is paid here by bKash send money
 * (owner, 2026-12-11), or in cash to the partner / specialist when the work is done. Nothing shows while nothing is due.
 */
export function ClientDueButton({ userId }: { userId: string }) {
  const { dueAmount, orders, isLoaded } = useClientDue(userId);
  const [isOpen, setIsOpen] = useState(false);

  if (!isLoaded || dueAmount <= 0) return null;
  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        title={`${formatTaka(dueAmount)} due`}
        className="btn-solid-ink shrink-0 cursor-pointer rounded-[10px] bg-ink px-[14px] py-[10px] text-[14px] font-semibold text-white"
      >
        Pay Now
      </button>

      {isOpen && (
        <SidePanelShell title="What I owe" onClose={() => setIsOpen(false)}>
          <div className="mb-[12px] rounded-[14px] border border-line bg-white p-[16px]">
            <p className="text-[13px] font-semibold text-muted">Due</p>
            <p className="text-[26px] font-semibold tracking-[-0.5px] text-[#d64545]">{formatTaka(dueAmount)}</p>
            <p className="text-[12px] font-medium leading-relaxed text-muted">
              {orders.length} orders still have money due. You can pay online here, or pay cash to whoever did the work when it is finished.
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
          <span className="truncate text-[12px] font-medium text-muted">{order.service?.name ?? 'Service'}</span>
        </span>
        <span className="shrink-0 text-[15px] font-semibold text-ink">{formatTaka(due)}</span>
      </div>

      {isPayable ? (
        <div className="mt-[10px]">
          <BkashManualPay purpose="ORDER_ADVANCE" orderId={order.id} amount={due} submitLabel={`I have sent ${formatTaka(due)}`} />
        </div>
      ) : (
<<<<<<< Updated upstream
        <p className="mt-[8px] text-[12px] font-medium text-[#b7791f]">একজন পার্টনার অর্ডারটি নেওয়ার পর এখান থেকে পেমেন্ট করা যাবে।</p>
=======
        <p className="mt-[8px] text-[12px] font-medium text-[#b7791f]">You can pay here once a partner has taken the order.</p>
>>>>>>> Stashed changes
      )}
    </div>
  );
}
