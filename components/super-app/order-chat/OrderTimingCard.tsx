'use client';

import { useEffect, useState } from 'react';
import { useOrderTiming } from '@/hooks/useOrderTiming';
import { formatDhakaTime, formatDuration, hoursTextToMinutes, sanitizeHoursInput } from '@/lib/duration';
import { arrivalOpensAt, awaitsArrival } from '@/lib/order-countdown';
import { Order, OrderStatus, OrderTimeExtension, TimeExtensionKind } from '@/types/order.types';

type Viewer = 'CUSTOMER' | 'PROVIDER' | 'ADMIN';

/** Same limits as the backend (order-timing/timing-rules.ts). */
const MIN_EXTENSION_MIN = 15;
const MAX_EXTENSION_MIN = 8 * 60;
const ARRIVAL_DISPUTE_WINDOW_MS = 24 * 60 * 60 * 1000;

const EXTENSION_STATUS_LABEL: Record<OrderTimeExtension['status'], string> = {
  PENDING: 'উত্তরের অপেক্ষায়',
  ACCEPTED: 'Accept করা হয়েছে',
  DECLINED: 'ফিরিয়ে দেওয়া হয়েছে',
  AUTO_ACCEPTED: 'উত্তর না আসায় নিজে থেকে Accept',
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
 * When the provider comes and by when the work is done, in the order chat (the same card for every role).
 * - Before arriving: the booked slot and the arrival deadline; late (red) once it passes.
 * - The provider / technician presses "পৌঁছেছি, কাজ শুরু": the work time starts; late once it runs out.
 * - Either deadline can be moved by asking for more time before it passes; the customer accepts or declines
 *   (no answer in 30 minutes = accepted). On hold the clock stops.
 * - The customer can say the provider did not actually come; an admin decides.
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
    viewer === 'PROVIDER' && isRunning && !isOnHold && !isDone && deadline !== null && new Date(deadline).getTime() > now && kindRequests.length < 2 && !kindRequests.some((extension) => extension.status === 'PENDING');
  const askMinutes = hoursTextToMinutes(askHours);
  const isAskValid = askMinutes !== null && askMinutes >= MIN_EXTENSION_MIN && askMinutes <= MAX_EXTENSION_MIN && askReason.trim().length >= 3;

  const canDispute = viewer === 'CUSTOMER' && timing.arrivedAt && !timing.arrivalDisputedAt && now - new Date(timing.arrivedAt).getTime() < ARRIVAL_DISPUTE_WINDOW_MS;

  const phaseBadge = isDone ? (
    <span className={`${badgeClass} ${timing.arrivalLateMin > 0 || timing.workLateMin > 0 ? 'bg-[#fff4e5] text-[#b7791f]' : 'bg-secondary text-ink'}`}>
      {timing.arrivalLateMin > 0 || timing.workLateMin > 0 ? 'দেরিতে শেষ' : 'সময়মতো'}
    </span>
  ) : isOnHold ? (
    <span className={`${badgeClass} bg-[#fff4e5] text-[#b7791f]`}>Hold: সময় থেমে আছে</span>
  ) : isArrivalLate ? (
    <span className={lateBadge}>আসতে লেট {formatDuration(arrivalLateMin)}</span>
  ) : isWorkLate ? (
    <span className={lateBadge}>কাজে লেট {formatDuration(workLateMin)}</span>
  ) : timing.arrivedAt ? (
    <span className={`${badgeClass} bg-secondary text-ink`}>কাজ চলছে</span>
  ) : (
    <span className={`${badgeClass} bg-surface text-muted`}>আসার অপেক্ষায়</span>
  );

  return (
    <div className="w-full max-w-[420px] self-center rounded-[16px] border border-line bg-white p-[14px]">
      <div className="mb-[8px] flex items-center justify-between gap-[8px]">
        <p className="text-[15px] font-semibold text-ink">সময়সূচি</p>
        {phaseBadge}
      </div>

      <div className="flex flex-col gap-[4px] text-[13px] text-ink">
        <p>
          <span className="text-muted">আসার সময়: </span>
          {formatDhakaTime(timing.slotStart)} – {formatDhakaTime(timing.slotEnd, false)}
        </p>
        {!timing.arrivedAt && timing.arriveBy !== timing.slotEnd && (
          <p>
            <span className="text-muted">আসতে হবে: </span>
            {formatDhakaTime(timing.arriveBy)}-এর মধ্যে
          </p>
        )}
        {timing.arrivedAt && (
          <p>
            <span className="text-muted">পৌঁছেছেন: </span>
            {formatDhakaTime(timing.arrivedAt)}
            {timing.arrivalLateMin > 0 && <span className="text-[#d64545]"> ({formatDuration(timing.arrivalLateMin)} দেরিতে)</span>}
          </p>
        )}
        <p>
          <span className="text-muted">কাজের সময়: </span>
          {formatDuration(timing.workMinutes)}
          {timing.finishBy && (
            <>
              <span className="text-muted">, শেষ করতে হবে </span>
              {formatDhakaTime(timing.finishBy)}-এর মধ্যে
              {!isDone && !isOnHold && !isWorkLate && <span className="text-muted"> ({formatDuration(minutesUntil(timing.finishBy, now))} বাকি)</span>}
            </>
          )}
        </p>
        {isDone && timing.workLateMin > 0 && <p className="text-[#d64545]">কাজ শেষ হয়েছে {formatDuration(timing.workLateMin)} দেরিতে।</p>}
      </div>

      {viewer === 'ADMIN' && timing.needsReassign && (
        <p className="mt-[10px] rounded-[8px] bg-[#fdecec] px-[10px] py-[8px] text-[12px] font-semibold text-[#d64545]">
          প্রোভাইডার ২ ঘণ্টার বেশি লেট, এখনো পৌঁছাননি। কথা বলুন বা অন্য প্রোভাইডারকে দিন।
        </p>
      )}

      {/* Shown from the moment the order is taken, so the provider knows it is there; pressable from 12 hours before the slot. */}
      {viewer === 'PROVIDER' && awaitsArrival(order) && (
        <>
          <button
            type="button"
            disabled={!timing.canMarkArrived || markArrived.isPending}
            onClick={() => markArrived.mutate()}
            className="mt-[12px] h-[40px] w-full cursor-pointer rounded-[10px] bg-primary text-[14px] font-semibold text-white hover:bg-primary/90 disabled:cursor-not-allowed disabled:bg-primary-disabled"
          >
            {markArrived.isPending ? 'Saving...' : 'পৌঁছেছি, কাজ শুরু'}
          </button>
          <p className="mt-[6px] text-[12px] text-muted">
            {timing.canMarkArrived
              ? 'কাস্টমারের বাসায় পৌঁছে চাপুন। এরপর কাজের সময় গোনা শুরু হবে।'
              : `${formatDhakaTime(arrivalOpensAt(timing.slotStart))} থেকে চাপা যাবে।`}
            {order.isPricePending && ' দাম পাঠানো যাবে পৌঁছানোর পর।'}
          </p>
        </>
      )}

      {/* Requests for more time, newest first. */}
      {extensions.length > 0 && (
        <div className="mt-[12px] flex flex-col gap-[8px] border-t border-line pt-[10px]">
          {extensions.map((extension) => {
            const isOpen = extension.status === 'PENDING';
            const canAnswer = isOpen && isRunning && (viewer === 'CUSTOMER' || (viewer === 'ADMIN' && canResolveDispute));
            return (
              <div key={extension.id} className={`rounded-[10px] border p-[10px] ${isOpen ? 'border-primary' : 'border-line'}`}>
                <div className="flex items-center justify-between gap-[8px]">
                  <p className="text-[13px] font-semibold text-ink">
                    {extension.kind === 'ARRIVAL' ? 'আসতে' : 'কাজ শেষ করতে'} আরও {formatDuration(extension.minutes)} চাইছেন
                  </p>
                  <span className={`${badgeClass} ${isOpen ? 'bg-[#fff4e5] text-[#b7791f]' : extension.status === 'DECLINED' ? 'bg-surface text-muted' : 'bg-secondary text-ink'}`}>
                    {EXTENSION_STATUS_LABEL[extension.status]}
                  </span>
                </div>
                <p className="mt-[4px] text-[12px] text-muted">
                  “{extension.reason}”{extension.requestedByName ? `: ${extension.requestedByName}` : ''}
                </p>
                {isOpen && <p className="mt-[4px] text-[12px] text-muted">{formatDhakaTime(extension.autoAcceptAt, false)}-এর মধ্যে উত্তর না দিলে নিজে থেকে Accept হবে।</p>}
                {canAnswer && (
                  <div className="mt-[8px] flex gap-[8px]">
                    <button
                      type="button"
                      disabled={respond.isPending}
                      onClick={() => respond.mutate({ id: extension.id, accept: false })}
                      className="h-[40px] flex-1 cursor-pointer rounded-[10px] border border-chip bg-white text-[14px] font-semibold text-ink hover:bg-surface disabled:cursor-not-allowed"
                    >
                      না
                    </button>
                    <button
                      type="button"
                      disabled={respond.isPending}
                      onClick={() => respond.mutate({ id: extension.id, accept: true })}
                      className="h-[40px] flex-1 cursor-pointer rounded-[10px] bg-primary text-[14px] font-semibold text-white hover:bg-primary/90 disabled:cursor-not-allowed disabled:bg-primary-disabled"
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
            <p className="text-[13px] font-semibold text-ink">{kind === 'ARRIVAL' ? 'আসতে আরও সময় চান' : 'কাজ শেষ করতে আরও সময় চান'}</p>
            <input
              inputMode="decimal"
              value={askHours}
              onChange={(event) => setAskHours(sanitizeHoursInput(event.target.value))}
              placeholder="কত ঘণ্টা? (যেমন 1 বা 1.5, সর্বোচ্চ 8)"
              className="h-[40px] w-full rounded-[8px] border border-line px-[10px] text-[14px] font-medium text-ink outline-none placeholder:text-muted focus:border-primary"
            />
            <textarea
              value={askReason}
              onChange={(event) => setAskReason(event.target.value)}
              maxLength={300}
              rows={2}
              placeholder={kind === 'ARRIVAL' ? 'কেন? (যেমন রাস্তায় জ্যাম, আগের কাজে আটকে আছি)' : 'কেন? (যেমন কাজ বড়, পার্টস লাগবে)'}
              className="w-full resize-none rounded-[8px] border border-line p-[10px] text-[14px] font-medium text-ink outline-none placeholder:text-muted focus:border-primary"
            />
            <p className="text-[12px] text-muted">কাস্টমার Accept করলে সময়সীমা পেছাবে; ৩০ মিনিটে উত্তর না দিলে নিজে থেকে Accept হবে। প্রতিবার সর্বোচ্চ ২ বার চাওয়া যায়।</p>
            <div className="flex gap-[8px]">
              <button type="button" onClick={() => setIsAsking(false)} className="h-[40px] flex-1 cursor-pointer rounded-[10px] border border-chip bg-white text-[14px] font-semibold text-ink hover:bg-surface">
                বাদ দিন
              </button>
              <button
                type="submit"
                disabled={!isAskValid || requestExtension.isPending}
                className="h-[40px] flex-1 cursor-pointer rounded-[10px] bg-primary text-[14px] font-semibold text-white hover:bg-primary/90 disabled:cursor-not-allowed disabled:bg-primary-disabled"
              >
                {requestExtension.isPending ? 'Sending...' : 'অনুরোধ পাঠান'}
              </button>
            </div>
          </form>
        ) : (
          <button
            type="button"
            onClick={() => setIsAsking(true)}
            className="mt-[10px] h-[40px] w-full cursor-pointer rounded-[10px] border border-chip bg-white text-[14px] font-semibold text-ink hover:bg-surface"
          >
            {kind === 'ARRIVAL' ? 'আসতে দেরি হবে? সময় চান' : 'কাজে আরও সময় লাগবে? সময় চান'}
          </button>
        ))}

      {canDispute && (
        <button
          type="button"
          disabled={disputeArrival.isPending}
          onClick={() => {
            if (window.confirm('প্রোভাইডার কি সত্যিই আসেননি? Admin বিষয়টি দেখবেন।')) disputeArrival.mutate();
          }}
          className="mt-[10px] w-full cursor-pointer text-center text-[13px] font-semibold text-[#d64545] underline disabled:cursor-not-allowed"
        >
          প্রোভাইডার আসেননি?
        </button>
      )}

      {timing.arrivalDisputedAt && (
        <div className="mt-[10px] rounded-[8px] bg-[#fff4e5] px-[10px] py-[8px] text-[12px] font-medium text-[#b7791f]">
          {timing.arrivalDisputeConfirmed === null
            ? viewer === 'CUSTOMER'
              ? 'আপনি জানিয়েছেন প্রোভাইডার আসেননি। Admin বিষয়টি দেখছেন।'
              : 'কাস্টমার জানিয়েছেন প্রোভাইডার আসেননি। Admin-এর সিদ্ধান্তের অপেক্ষায়।'
            : timing.arrivalDisputeConfirmed
              ? 'Admin নিশ্চিত করেছেন: প্রোভাইডার আসেননি।'
              : 'Admin দেখেছেন: প্রোভাইডার এসেছিলেন।'}
          {viewer === 'ADMIN' && canResolveDispute && timing.arrivalDisputeConfirmed === null && (
            <div className="mt-[8px] flex gap-[8px]">
              <button
                type="button"
                disabled={resolveDispute.isPending}
                onClick={() => resolveDispute.mutate(false)}
                className="h-[40px] flex-1 cursor-pointer rounded-[10px] border border-chip bg-white text-[14px] font-semibold text-ink hover:bg-surface"
              >
                এসেছিলেন
              </button>
              <button
                type="button"
                disabled={resolveDispute.isPending}
                onClick={() => resolveDispute.mutate(true)}
                className="h-[40px] flex-1 cursor-pointer rounded-[10px] bg-[#d64545] text-[14px] font-semibold text-white hover:bg-[#d64545]/90"
              >
                সত্যি আসেননি
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
