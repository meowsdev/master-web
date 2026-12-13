'use client';

import { useEffect, useState } from 'react';
import { useOrderTiming } from '@/hooks/useOrderTiming';
import { formatDhakaTime, formatDuration, hoursTextToMinutes, sanitizeHoursInput } from '@/lib/duration';
import { arrivalOpensAt, awaitsArrival } from '@/lib/order-countdown';
import { chatActionClass } from './chat-action';
import { Order, OrderStatus, OrderTimeExtension, TimeExtensionKind } from '@/types/order.types';

type Viewer = 'CLIENT' | 'PARTNER' | 'ADMIN';

/** Same limits as the backend (order-timing/timing-rules.ts). */
const MIN_EXTENSION_MIN = 15;
const MAX_EXTENSION_MIN = 8 * 60;
const ARRIVAL_DISPUTE_WINDOW_MS = 24 * 60 * 60 * 1000;

const EXTENSION_STATUS_LABEL: Record<OrderTimeExtension['status'], string> = {
  PENDING: 'Waiting for an answer',
  ACCEPTED: 'Accepted',
  DECLINED: 'Declined',
  AUTO_ACCEPTED: 'Accepted automatically, nobody answered',
};

const minutesSince = (iso: string, now: number) => Math.max(0, Math.round((now - new Date(iso).getTime()) / 60_000));
const minutesUntil = (iso: string, now: number) => Math.max(0, Math.round((new Date(iso).getTime() - now) / 60_000));

/** Re-renders every minute, so "late by" and "time left" keep moving without a reload. */
function useNow() {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 60_000);
    return () => clearInterval(timer);
  }, []);
  return now;
}

const badgeClass = 'shrink-0 rounded-full px-[8px] py-[2px] text-[11px] font-semibold';
const lateBadge = `${badgeClass} bg-[#fdecec] text-[#d64545]`;

/*
 * When the partner comes and by when the work is done, in the order chat (the same card for every role).
 * - Before arriving: the booked slot and the arrival deadline; late (red) once it passes.
<<<<<<< Updated upstream
 * - The partner / specialist presses "পৌঁছেছি, কাজ শুরু": the work time starts; late once it runs out.
=======
 * - The partner / specialist presses "I have arrived, start the work": the work time starts; late once it runs out.
>>>>>>> Stashed changes
 * - Either deadline can be moved by asking for more time before it passes; the client accepts or declines
 *   (no answer in 30 minutes = accepted). On hold the clock stops.
 * - The client can say the partner did not actually come; an admin decides.
 */
export function OrderTimingCard({ order, userId, viewer, canResolveDispute = false }: { order: Order; userId: string; viewer: Viewer; canResolveDispute?: boolean }) {
  const timing = order.timing;
  const now = useNow();
  const { extensions, markArrived, requestExtension, respond, disputeArrival, resolveDispute } = useOrderTiming(order, userId);
  const [isAsking, setIsAsking] = useState(false);
  const [askHours, setAskHours] = useState('');
  const [askReason, setAskReason] = useState('');
  if (!timing) return null;

  const isRunning = order.orderStatus === OrderStatus.ACCEPTED || order.orderStatus === OrderStatus.IN_PROGRESS;
  const isOnHold = Boolean(order.isOnHold);
  const isDone = timing.phase === 'DONE';
  // Live lateness while running (the server's numbers are as of the last fetch); final numbers once done or on hold.
  const arrivalLateMin = !timing.arrivedAt && isRunning && !isOnHold ? minutesSince(timing.arriveBy, now) : timing.arrivalLateMin;
  const workLateMin = timing.finishBy && !isDone && isRunning && !isOnHold ? minutesSince(timing.finishBy, now) : timing.workLateMin;
  const isArrivalLate = !timing.arrivedAt && arrivalLateMin > 0 && !isDone;
  const isWorkLate = Boolean(timing.arrivedAt) && workLateMin > 0 && !isDone;

  const kind: TimeExtensionKind = timing.arrivedAt ? 'WORK' : 'ARRIVAL';
  const deadline = kind === 'ARRIVAL' ? timing.arriveBy : timing.finishBy;
  const kindRequests = extensions.filter((extension) => extension.kind === kind);
  const canAskForTime =
    viewer === 'PARTNER' && isRunning && !isOnHold && !isDone && deadline !== null && new Date(deadline).getTime() > now && kindRequests.length < 2 && !kindRequests.some((extension) => extension.status === 'PENDING');
  const askMinutes = hoursTextToMinutes(askHours);
  const isAskValid = askMinutes !== null && askMinutes >= MIN_EXTENSION_MIN && askMinutes <= MAX_EXTENSION_MIN && askReason.trim().length >= 3;

  const canDispute = viewer === 'CLIENT' && timing.arrivedAt && !timing.arrivalDisputedAt && now - new Date(timing.arrivedAt).getTime() < ARRIVAL_DISPUTE_WINDOW_MS;

  const phaseBadge = isDone ? (
    <span className={`${badgeClass} ${timing.arrivalLateMin > 0 || timing.workLateMin > 0 ? 'bg-[#fff4e5] text-[#b7791f]' : 'bg-secondary text-ink'}`}>
      {timing.arrivalLateMin > 0 || timing.workLateMin > 0 ? 'Finished late' : 'On time'}
    </span>
  ) : isOnHold ? (
    <span className={`${badgeClass} bg-[#fff4e5] text-[#b7791f]`}>Hold: the clock is stopped</span>
  ) : isArrivalLate ? (
    <span className={lateBadge}>{formatDuration(arrivalLateMin)} late to arrive</span>
  ) : isWorkLate ? (
    <span className={lateBadge}>{formatDuration(workLateMin)} late on the work</span>
  ) : timing.arrivedAt ? (
    <span className={`${badgeClass} bg-secondary text-ink`}>Work in progress</span>
  ) : (
    <span className={`${badgeClass} bg-surface text-muted`}>Waiting for arrival</span>
  );

  return (
    <div className="w-full max-w-[420px] self-center rounded-[16px] border border-line bg-white p-[14px]">
      <div className="mb-[8px] flex items-center justify-between gap-[8px]">
        <p className="text-[15px] font-semibold text-ink">Schedule</p>
        {phaseBadge}
      </div>

      <div className="flex flex-col gap-[4px] text-[13px] text-ink">
        <p>
          <span className="text-muted">Arrival window: </span>
          {formatDhakaTime(timing.slotStart)} – {formatDhakaTime(timing.slotEnd, false)}
        </p>
        {!timing.arrivedAt && timing.arriveBy !== timing.slotEnd && (
          <p>
            <span className="text-muted">Must arrive by: </span>
            {formatDhakaTime(timing.arriveBy)}
          </p>
        )}
        {timing.arrivedAt && (
          <p>
            <span className="text-muted">Arrived: </span>
            {formatDhakaTime(timing.arrivedAt)}
            {timing.arrivalLateMin > 0 && <span className="text-[#d64545]"> ({formatDuration(timing.arrivalLateMin)} late)</span>}
          </p>
        )}
        <p>
          <span className="text-muted">Work time: </span>
          {formatDuration(timing.workMinutes)}
          {timing.finishBy && (
            <>
              <span className="text-muted">, must finish by </span>
              {formatDhakaTime(timing.finishBy)}
              {!isDone && !isOnHold && !isWorkLate && <span className="text-muted"> ({formatDuration(minutesUntil(timing.finishBy, now))} left)</span>}
            </>
          )}
        </p>
        {isDone && timing.workLateMin > 0 && <p className="text-[#d64545]">The work finished {formatDuration(timing.workLateMin)} late.</p>}
      </div>

      {viewer === 'ADMIN' && timing.needsReassign && (
        <p className="mt-[10px] rounded-[8px] bg-[#fdecec] px-[10px] py-[8px] text-[12px] font-semibold text-[#d64545]">
<<<<<<< Updated upstream
          পার্টনার ২ ঘণ্টার বেশি লেট, এখনো পৌঁছাননি। কথা বলুন বা অন্য পার্টনারকে দিন।
=======
          The partner is more than 2 hours late and has not arrived. Talk to them, or give the order to another partner.
>>>>>>> Stashed changes
        </p>
      )}

      {/* Shown from the moment the order is taken, so the partner knows it is there; pressable from 12 hours before the slot. */}
      {viewer === 'PARTNER' && awaitsArrival(order) && (
        <>
          <button
            type="button"
            disabled={!timing.canMarkArrived || markArrived.isPending}
            onClick={() => markArrived.mutate()}
            className={`mt-[12px] w-full ${chatActionClass}`}
          >
            {markArrived.isPending ? 'Saving...' : 'Arrived, start work'}
          </button>
          <p className="mt-[6px] text-[12px] text-muted">
            {timing.canMarkArrived
<<<<<<< Updated upstream
              ? 'ক্লায়েন্টের বাসায় পৌঁছে চাপুন। এরপর কাজের সময় গোনা শুরু হবে।'
              : `${formatDhakaTime(arrivalOpensAt(timing.slotStart))} থেকে চাপা যাবে।`}
            {order.isPricePending && ' দাম পাঠানো যাবে পৌঁছানোর পর।'}
=======
              ? 'Tap this once you reach the client’s home. The work clock starts then.'
              : `It can be tapped from ${formatDhakaTime(arrivalOpensAt(timing.slotStart))}.`}
            {order.isPricePending && ' The price can be sent after you arrive.'}
>>>>>>> Stashed changes
          </p>
        </>
      )}

      {/* Requests for more time, newest first. */}
      {extensions.length > 0 && (
        <div className="mt-[12px] flex flex-col gap-[8px] border-t border-line pt-[10px]">
          {extensions.map((extension) => {
            const isOpen = extension.status === 'PENDING';
            const canAnswer = isOpen && isRunning && (viewer === 'CLIENT' || (viewer === 'ADMIN' && canResolveDispute));
            return (
              <div key={extension.id} className={`rounded-[10px] border p-[10px] ${isOpen ? 'border-primary' : 'border-line'}`}>
                <div className="flex items-center justify-between gap-[8px]">
                  <p className="text-[13px] font-semibold text-ink">
                    Asking for {formatDuration(extension.minutes)} more {extension.kind === 'ARRIVAL' ? 'to arrive' : 'to finish the work'}
                  </p>
                  <span className={`${badgeClass} ${isOpen ? 'bg-[#fff4e5] text-[#b7791f]' : extension.status === 'DECLINED' ? 'bg-surface text-muted' : 'bg-secondary text-ink'}`}>
                    {EXTENSION_STATUS_LABEL[extension.status]}
                  </span>
                </div>
                <p className="mt-[4px] text-[12px] text-muted">
                  “{extension.reason}”{extension.requestedByName ? `: ${extension.requestedByName}` : ''}
                </p>
                {isOpen && <p className="mt-[4px] text-[12px] text-muted">Accepted automatically if nobody answers by {formatDhakaTime(extension.autoAcceptAt, false)}.</p>}
                {canAnswer && (
                  <div className="mt-[8px] flex gap-[8px]">
                    <button
                      type="button"
                      disabled={respond.isPending}
                      onClick={() => respond.mutate({ id: extension.id, accept: false })}
                      className="h-[40px] flex-1 cursor-pointer rounded-[10px] border border-chip bg-white text-[14px] font-semibold text-ink hover:bg-surface disabled:cursor-not-allowed"
                    >
                      No
                    </button>
                    <button
                      type="button"
                      disabled={respond.isPending}
                      onClick={() => respond.mutate({ id: extension.id, accept: true })}
                      className={`flex-1 ${chatActionClass}`}
                    >
                      Accept
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {canAskForTime &&
        (isAsking ? (
          <form
            className="mt-[12px] flex flex-col gap-[8px] border-t border-line pt-[10px]"
            onSubmit={(event) => {
              event.preventDefault();
              if (!isAskValid || askMinutes === null) return;
              requestExtension.mutate(
                { kind, minutes: askMinutes, reason: askReason.trim() },
                {
                  onSuccess: () => {
                    setIsAsking(false);
                    setAskHours('');
                    setAskReason('');
                  },
                },
              );
            }}
          >
            <p className="text-[13px] font-semibold text-ink">{kind === 'ARRIVAL' ? 'Ask for more time to arrive' : 'Ask for more time to finish the work'}</p>
            <input
              inputMode="decimal"
              value={askHours}
              onChange={(event) => setAskHours(sanitizeHoursInput(event.target.value))}
              placeholder="How many hours? (e.g. 1 or 1.5, at most 8)"
              className="h-[40px] w-full rounded-[8px] border border-line px-[10px] text-[14px] font-medium text-ink outline-none placeholder:text-muted focus:border-primary"
            />
            <textarea
              value={askReason}
              onChange={(event) => setAskReason(event.target.value)}
              maxLength={300}
              rows={2}
              placeholder={kind === 'ARRIVAL' ? 'Why? (e.g. traffic jam, stuck on an earlier job)' : 'Why? (e.g. the job is big, parts are needed)'}
              className="w-full resize-none rounded-[8px] border border-line p-[10px] text-[14px] font-medium text-ink outline-none placeholder:text-muted focus:border-primary"
            />
<<<<<<< Updated upstream
            <p className="text-[12px] text-muted">ক্লায়েন্ট Accept করলে সময়সীমা পেছাবে; ৩০ মিনিটে উত্তর না দিলে নিজে থেকে Accept হবে। প্রতিবার সর্বোচ্চ ২ বার চাওয়া যায়।</p>
=======
            <p className="text-[12px] text-muted">If the client accepts, the deadline moves; with no answer in 30 minutes it is accepted automatically. You can ask at most twice each time.</p>
>>>>>>> Stashed changes
            <div className="flex gap-[8px]">
              <button type="button" onClick={() => setIsAsking(false)} className="h-[40px] flex-1 cursor-pointer rounded-[10px] border border-chip bg-white text-[14px] font-semibold text-ink hover:bg-surface">
                Cancel
              </button>
              <button
                type="submit"
                disabled={!isAskValid || requestExtension.isPending}
                className={`flex-1 ${chatActionClass}`}
              >
                {requestExtension.isPending ? 'Sending...' : 'Send the request'}
              </button>
            </div>
          </form>
        ) : (
          <button
            type="button"
            onClick={() => setIsAsking(true)}
            className="mt-[10px] h-[40px] w-full cursor-pointer rounded-[10px] border border-chip bg-white text-[14px] font-semibold text-ink hover:bg-surface"
          >
            {kind === 'ARRIVAL' ? 'Running late? Ask for more time' : 'Need more time on the work? Ask for it'}
          </button>
        ))}

      {canDispute && (
        <button
          type="button"
          disabled={disputeArrival.isPending}
          onClick={() => {
<<<<<<< Updated upstream
            if (window.confirm('পার্টনার কি সত্যিই আসেননি? Admin বিষয়টি দেখবেন।')) disputeArrival.mutate();
          }}
          className="mt-[10px] w-full cursor-pointer text-center text-[13px] font-semibold text-[#d64545] underline disabled:cursor-not-allowed"
        >
          পার্টনার আসেননি?
=======
            if (window.confirm('Did the partner really not come? An admin will look into it.')) disputeArrival.mutate();
          }}
          className="mt-[10px] w-full cursor-pointer text-center text-[13px] font-semibold text-[#d64545] underline disabled:cursor-not-allowed"
        >
          The partner did not come?
>>>>>>> Stashed changes
        </button>
      )}

      {timing.arrivalDisputedAt && (
        <div className="mt-[10px] rounded-[8px] bg-[#fff4e5] px-[10px] py-[8px] text-[12px] font-medium text-[#b7791f]">
          {timing.arrivalDisputeConfirmed === null
            ? viewer === 'CLIENT'
<<<<<<< Updated upstream
              ? 'আপনি জানিয়েছেন পার্টনার আসেননি। Admin বিষয়টি দেখছেন।'
              : 'ক্লায়েন্ট জানিয়েছেন পার্টনার আসেননি। Admin-এর সিদ্ধান্তের অপেক্ষায়।'
            : timing.arrivalDisputeConfirmed
              ? 'Admin নিশ্চিত করেছেন: পার্টনার আসেননি।'
              : 'Admin দেখেছেন: পার্টনার এসেছিলেন।'}
=======
              ? 'You reported that the partner did not come. An admin is looking into it.'
              : 'The client reported that the partner did not come. Waiting for an admin’s decision.'
            : timing.arrivalDisputeConfirmed
              ? 'An admin confirmed: the partner did not come.'
              : 'An admin found that the partner did come.'}
>>>>>>> Stashed changes
          {viewer === 'ADMIN' && canResolveDispute && timing.arrivalDisputeConfirmed === null && (
            <div className="mt-[8px] flex gap-[8px]">
              <button
                type="button"
                disabled={resolveDispute.isPending}
                onClick={() => resolveDispute.mutate(false)}
                className="h-[40px] flex-1 cursor-pointer rounded-[10px] border border-chip bg-white text-[14px] font-semibold text-ink hover:bg-surface"
              >
                They did come
              </button>
              <button
                type="button"
                disabled={resolveDispute.isPending}
                onClick={() => resolveDispute.mutate(true)}
                className="h-[40px] flex-1 cursor-pointer rounded-[10px] bg-[#d64545] text-[14px] font-semibold text-white hover:bg-[#d64545]/90"
              >
                They really did not come
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
