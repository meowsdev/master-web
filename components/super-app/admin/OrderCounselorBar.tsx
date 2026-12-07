'use client';

import { useOrderCounselors } from '@/hooks/useOrderCounselors';
import { useStaffPermissions } from '@/hooks/useStaffPermissions';
import { useOrderPanelStore } from '@/store/useOrderPanelStore';
import { Order } from '@/types/order.types';

/*
 * Staff order chat, under the header: which counselor looks after this order, and (admin, manager, a counselor with
 * the admin's switch) "হ্যান্ডওভার" to give it to another counselor. Hidden while there are no counselors at all.
 */
export function OrderCounselorBar({ order, userId }: { order: Order; userId: string }) {
  const { data: counselors = [], isLoading } = useOrderCounselors(userId);
  const { canHandoverOrders } = useStaffPermissions();
  const openPanel = useOrderPanelStore((state) => state.open);
  if (isLoading || counselors.length === 0) return null;

  const counselor = counselors.find((c) => c.id === order.counselorId);
  const name = order.counselorId === userId ? 'আপনি' : (counselor?.name ?? (order.counselorId ? 'কাউন্সেলর' : null));

  return (
    <div className="flex shrink-0 items-center justify-between gap-[12px] border-b border-line bg-white px-[16px] py-[6px]">
      <p className="min-w-0 truncate text-[13px] font-medium text-muted">
        কাউন্সেলর: <span className="font-semibold text-ink">{name ?? 'এখনো কেউ নেই'}</span>
      </p>
      {canHandoverOrders && (
        <button
          type="button"
          onClick={() => openPanel(order.id, 'counselorHandover')}
          className="h-[32px] shrink-0 cursor-pointer rounded-[10px] border border-chip bg-white px-[12px] text-[13px] font-semibold text-ink hover:bg-surface"
        >
          হ্যান্ডওভার
        </button>
      )}
    </div>
  );
}
