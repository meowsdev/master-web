'use client';

import { TimedCard } from '@/hooks/useOrderCardTimes';
import { useOrderScheduleChange } from '@/hooks/useOrderScheduleChange';
import { OrderScheduleChange } from '@/types/order-schedule.types';
import { Order } from '@/types/order.types';
import { chatActionClass, chatActionPlainClass } from './chat-action';

const badgeClass = 'shrink-0 rounded-full px-[8px] py-[2px] text-[11px] font-semibold';

const ROLE_LABEL: Record<string, string> = {
<<<<<<< Updated upstream
  CLIENT: 'ক্লায়েন্ট',
  PARTNER: 'পার্টনার',
  SPECIALIST: 'স্পেশালিস্ট',
  ADMIN: 'অ্যাডমিন',
  MANAGER: 'ম্যানেজার',
  SUPPORT: 'সাপোর্ট',
  HR: 'এইচআর',
  COUNSELOR: 'কাউন্সিলর',
=======
  CLIENT: 'Client',
  PARTNER: 'Partner',
  SPECIALIST: 'Specialist',
  ADMIN: 'Admin',
  MANAGER: 'Manager',
  SUPPORT: 'Support',
  HR: 'HR',
  COUNSELOR: 'Counselor',
>>>>>>> Stashed changes
};

/** "2026-12-14" → "14 December" (Bangla words, English digits), read as a calendar day. */
const dayText = (iso: string) =>
  new Date(`${iso}T00:00:00.000Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', timeZone: 'UTC' });

const scheduleText = (date: string, slot: string) => (slot ? `${dayText(date)}, ${slot}` : dayText(date));

/** Hours and minutes until the three hours are over, so the one who must answer sees the clock. */
function autoApproveText(autoApproveAt: string | null, isDeadline: boolean) {
  if (!autoApproveAt) return null;
  const minutes = Math.round((new Date(autoApproveAt).getTime() - Date.now()) / 60_000);
  const what = isDeadline ? 'the new deadline' : 'the new time';
  if (minutes <= 0) return 'It takes effect on its own at any moment';
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  // A digital deadline waits three days, so it is counted in days first.
  const days = Math.floor(hours / 24);
  const left =
    days > 0
      ? `${days} day${days === 1 ? '' : 's'}${hours % 24 > 0 ? ` ${hours % 24} hour${hours % 24 === 1 ? '' : 's'}` : ''}`
      : hours > 0
        ? `${hours} hour${hours === 1 ? '' : 's'}${rest > 0 ? ` ${rest} minute${rest === 1 ? '' : 's'}` : ''}`
        : `${rest} minute${rest === 1 ? '' : 's'}`;
  return `If nobody answers within ${left}, ${what} takes effect`;
}

/*
 * Every change of the order's visit day / time, in the chat (one card for every role, owner 2026-12-10):
 * - waiting: from → to, who asked, why, and the three-hour clock; Yes / No for the side it waits for (and staff);
 * - answered: the new time, or that the old one stays.
 * The + menu's "Change schedule" sends the request; nothing here changes the order on its own.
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
  const who = change.isMine ? 'You' : (change.requestedByName || ROLE_LABEL[change.requestedByRole] || 'Someone');
  // No hour window on either side: this is a digital order's delivery deadline, not a visit.
  const isDeadline = !change.fromSlot && !change.toSlot;
  const isWaiting = change.state === 'PENDING';
  const badge = isWaiting ? (
    <span className={`${badgeClass} bg-surface text-muted`}>Waiting for an answer</span>
  ) : change.state === 'APPROVED' ? (
    <span className={`${badgeClass} bg-secondary text-ink`}>{change.isAutoApproved ? 'Took effect on its own' : 'In effect'}</span>
  ) : (
    <span className={`${badgeClass} bg-[#fff4e5] text-[#b7791f]`}>Not accepted</span>
  );

  return (
    <div className="w-full max-w-[420px] self-center rounded-[16px] border border-line bg-white p-[14px]">
      <div className="mb-[8px] flex items-center justify-between gap-[8px]">
        <p className="text-[15px] font-semibold text-ink">{isDeadline ? 'Deadline change' : 'Schedule change'}</p>
        {badge}
      </div>

      <div className="flex flex-col gap-[4px] text-[13px] text-ink">
        <p>
          <span className="text-muted">{isDeadline ? 'Old deadline: ' : 'Old time: '}</span>
          {scheduleText(change.fromDate, change.fromSlot)}
        </p>
        <p>
          <span className="text-muted">{isDeadline ? 'New deadline: ' : 'New time: '}</span>
          <span className="font-semibold">{scheduleText(change.toDate, change.toSlot)}</span>
        </p>
        <p className="text-muted">{who} {isWaiting ? 'asked for the change' : 'made the change'}</p>
        {change.reason && (
          <p>
            <span className="text-muted">Reason: </span>
            {change.reason}
          </p>
        )}
        {change.state === 'REJECTED' && <p className="text-muted">{change.decisionNote || 'The earlier time stays.'}</p>}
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
                Yes, that works
              </button>
              <button type="button" disabled={isAnswering} onClick={() => onAnswer(false)} className={chatActionPlainClass}>
                No
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
