'use client';

import { TimedCard } from '@/hooks/useOrderCardTimes';
import { useOrderScheduleChange } from '@/hooks/useOrderScheduleChange';
import { OrderScheduleChange } from '@/types/order-schedule.types';
import { Order } from '@/types/order.types';
import { chatActionClass, chatActionPlainClass } from './chat-action';

const badgeClass = 'shrink-0 rounded-full px-[8px] py-[2px] text-[11px] font-semibold';

const ROLE_LABEL: Record<string, string> = {
  CUSTOMER: 'কাস্টমার',
  PROVIDER: 'প্রোভাইডার',
  TECHNICIAN: 'টেকনিশিয়ান',
  ADMIN: 'অ্যাডমিন',
  MANAGER: 'ম্যানেজার',
  SUPPORT: 'সাপোর্ট',
  HR: 'এইচআর',
  COUNSELOR: 'কাউন্সিলর',
};

/** "2026-12-14" → "14 ডিসেম্বর" (Bangla words, English digits), read as a calendar day. */
const dayText = (iso: string) =>
  new Date(`${iso}T00:00:00.000Z`).toLocaleDateString('bn-BD-u-nu-latn', { day: 'numeric', month: 'long', timeZone: 'UTC' });

const scheduleText = (date: string, slot: string) => (slot ? `${dayText(date)}, ${slot}` : dayText(date));

/** Hours and minutes until the three hours are over, so the one who must answer sees the clock. */
function autoApproveText(autoApproveAt: string | null, isDeadline: boolean) {
  if (!autoApproveAt) return null;
  const minutes = Math.round((new Date(autoApproveAt).getTime() - Date.now()) / 60_000);
  const what = isDeadline ? 'নতুন ডেডলাইনটিই' : 'নতুন সময়টিই';
  if (minutes <= 0) return 'যেকোনো সময় নিজে থেকেই চালু হয়ে যাবে';
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  // A digital deadline waits three days, so it is counted in days first.
  const days = Math.floor(hours / 24);
  const left =
    days > 0
      ? `${days} দিন${hours % 24 > 0 ? ` ${hours % 24} ঘণ্টা` : ''}`
      : hours > 0
        ? `${hours} ঘণ্টা${rest > 0 ? ` ${rest} মিনিট` : ''}`
        : `${rest} মিনিট`;
  return `${left} পরে উত্তর না এলে ${what} চালু হয়ে যাবে`;
}

/*
 * Every change of the order's visit day / time, in the chat (one card for every role, owner 2026-12-10):
 * - waiting: from → to, who asked, why, and the three-hour clock; হ্যাঁ / না for the side it waits for (and staff);
 * - answered: the new time, or that the old one stays.
 * The + menu's "শিডিউল চেঞ্জ" sends the request; nothing here changes the order on its own.
 *
 * Each change is its own item at its own moment (asked, or answered), so the chat reads in the order things
 * happened — never an older change under a newer one (owner, 2026-12-10).
 */
export function useScheduleChangeItems(order: Order, userId: string): TimedCard[] {
  const { changes, respond } = useOrderScheduleChange(order, userId);
  return changes.map((change) => ({
    key: `schedule-${change.id}`,
    at: new Date(change.decidedAt ?? change.createdAt).getTime(),
    node: (
      <ScheduleChangeRow
        change={change}
        isAnswering={respond.isPending}
        onAnswer={(approve) => respond.mutate({ id: change.id, approve })}
      />
    ),
  }));
}

function ScheduleChangeRow({
  change,
  isAnswering,
  onAnswer,
}: {
  change: OrderScheduleChange;
  isAnswering: boolean;
  onAnswer: (approve: boolean) => void;
}) {
  const who = change.isMine ? 'আপনি' : (change.requestedByName || ROLE_LABEL[change.requestedByRole] || 'একজন');
  // No hour window on either side: this is a digital order's delivery deadline, not a visit.
  const isDeadline = !change.fromSlot && !change.toSlot;
  const isWaiting = change.state === 'PENDING';
  const badge = isWaiting ? (
    <span className={`${badgeClass} bg-surface text-muted`}>উত্তরের অপেক্ষায়</span>
  ) : change.state === 'APPROVED' ? (
    <span className={`${badgeClass} bg-secondary text-ink`}>{change.isAutoApproved ? 'নিজে থেকে চালু' : 'চালু হয়েছে'}</span>
  ) : (
    <span className={`${badgeClass} bg-[#fff4e5] text-[#b7791f]`}>গ্রহণ করা হয়নি</span>
  );

  return (
    <div className="w-full max-w-[420px] self-center rounded-[16px] border border-line bg-white p-[14px]">
      <div className="mb-[8px] flex items-center justify-between gap-[8px]">
        <p className="text-[15px] font-semibold text-ink">{isDeadline ? 'ডেডলাইন বদল' : 'শিডিউল বদল'}</p>
        {badge}
      </div>

      <div className="flex flex-col gap-[4px] text-[13px] text-ink">
        <p>
          <span className="text-muted">{isDeadline ? 'আগের ডেডলাইন: ' : 'আগের সময়: '}</span>
          {scheduleText(change.fromDate, change.fromSlot)}
        </p>
        <p>
          <span className="text-muted">{isDeadline ? 'নতুন ডেডলাইন: ' : 'নতুন সময়: '}</span>
          <span className="font-semibold">{scheduleText(change.toDate, change.toSlot)}</span>
        </p>
        <p className="text-muted">{who} পরিবর্তন {isWaiting ? 'চেয়েছেন' : 'করেছেন'}</p>
        {change.reason && (
          <p>
            <span className="text-muted">কারণ: </span>
            {change.reason}
          </p>
        )}
        {change.state === 'REJECTED' && <p className="text-muted">{change.decisionNote || 'আগের সময়টিই থাকছে।'}</p>}
      </div>

      {isWaiting && (
        <>
          {autoApproveText(change.autoApproveAt, isDeadline) && (
            <p className="mt-[10px] rounded-[8px] bg-surface px-[10px] py-[8px] text-[12px] font-medium text-muted">
              {autoApproveText(change.autoApproveAt, isDeadline)}
            </p>
          )}
          {change.canAnswer && (
            <div className="mt-[12px] grid grid-cols-2 gap-[8px]">
              <button type="button" disabled={isAnswering} onClick={() => onAnswer(true)} className={chatActionClass}>
                হ্যাঁ, ঠিক আছে
              </button>
              <button type="button" disabled={isAnswering} onClick={() => onAnswer(false)} className={chatActionPlainClass}>
                না
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
