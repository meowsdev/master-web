'use client';

import { useOrderCounselors } from '@/hooks/useOrderCounselors';
import { Order } from '@/types/order.types';
import { SupportAvatar } from '../support/SupportAvatar';

/*
 * Staff order chat header, left of the status: the counselor looking after this order, their photo and name only
 * (no box, no border). Nothing while counselors have not loaded, when there are none, or when the order has none yet.
 * The handover is in the message box's + menu, with every other action.
 */
export function OrderCounselorTag({ order, userId }: { order: Order; userId: string }) {
  const { data: counselors = [] } = useOrderCounselors(userId);
  const counselor = order.counselorId ? counselors.find((c) => c.id === order.counselorId) : undefined;
  if (!counselor) return null;
  const name = counselor.name || 'কাউন্সেলর';

  return (
    <span title={`কাউন্সেলর: ${name}`} className="flex min-w-0 shrink items-center gap-[8px]">
      <SupportAvatar name={name} photo={counselor.profilePhoto} sizeClass="size-[28px]" />
      {/* Phones: the photo only (the title needs the room); the name is in its tooltip. */}
      <span className="hidden max-w-[160px] truncate text-[14px] font-semibold text-ink sm:inline">{name}</span>
    </span>
  );
}
