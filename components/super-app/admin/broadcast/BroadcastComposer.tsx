'use client';

import { useEffect, useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { fieldControlClass } from '@/components/modals/place-order/OrderField';
import { BroadcastAudience, BroadcastAudienceRole, BroadcastChannel, broadcastService } from '@/services/broadcast.service';
import { ChipRow } from '../../ChipRow';
import { BroadcastAudienceStep } from './BroadcastAudienceStep';
import { MAX_MESSAGE, MAX_TITLE, WHEN, apiError, bodyClass, dateTime, leadClass, stepLabelClass, toLocalInput, useDebounced } from './broadcast-options';

const inputClass = `${fieldControlClass} w-full rounded-[10px] border border-line px-[12px]`;

/*
 * Admin: one notice or offer to many people, in three steps the panel reads top to bottom — who gets it, what it
 * says, when it goes out — with the send bar pinned at the bottom so it is never scrolled away (owner, 2026-12-19).
 */
export function BroadcastComposer({ adminId, channel, initialRole, onSent }: { adminId: string; channel: BroadcastChannel; initialRole: BroadcastAudienceRole; onSent: () => void }) {
  const isNotification = channel === 'NOTIFICATION';
  const queryClient = useQueryClient();
  const [audience, setAudience] = useState<BroadcastAudience>({ audienceRole: initialRole, verification: 'ALL', presence: 'ALL', pickMode: 'ALL', topN: 5, includeIds: [], excludeIds: [] });
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [viaApp, setViaApp] = useState(true);
  const [viaSms, setViaSms] = useState(false);
  const [whenChoice, setWhenChoice] = useState<'NOW' | 'LATER'>('NOW');
  const [scheduledAt, setScheduledAt] = useState(() => toLocalInput(new Date(Date.now() + 60 * 60_000)));
  const [isConfirming, setIsConfirming] = useState(false);
  // "Now", refreshed every half minute: a time that has passed can no longer be scheduled.
  const [nowMs, setNowMs] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNowMs(Date.now()), 30_000);
    return () => clearInterval(timer);
  }, []);

  // Online or logged out is true of a person this minute, not in an hour: such a list only goes out now, whatever
  // was chosen before. Read off the audience rather than written back into the choice, so picking "Anytime" again
  // brings the admin's own "At a set time" back instead of silently losing it.
  const isMoment = audience.presence !== 'ALL';
  const when = isMoment ? 'NOW' : whenChoice;

  const sent: BroadcastAudience = useMemo(
    () => ({
      ...audience,
      topN: audience.pickMode === 'TOP' ? audience.topN : undefined,
      includeIds: audience.pickMode === 'SELECTED' ? audience.includeIds : undefined,
    }),
    [audience],
  );
  const debouncedAudience = useDebounced(sent);
  const preview = useQuery({
    queryKey: ['broadcast-preview', adminId, debouncedAudience],
    queryFn: () => broadcastService.preview(debouncedAudience),
    enabled: !(debouncedAudience.pickMode === 'SELECTED' && !debouncedAudience.includeIds?.length),
  });

  const count = audience.pickMode === 'SELECTED' && !audience.includeIds?.length ? 0 : (preview.data?.count ?? 0);
  const scheduleDate = when === 'LATER' ? new Date(scheduledAt) : null;
  const isScheduleValid = when === 'NOW' || (scheduleDate !== null && !Number.isNaN(scheduleDate.getTime()) && scheduleDate.getTime() > nowMs);
  const canSend = message.trim().length > 0 && (!isNotification || title.trim().length > 0) && (viaApp || viaSms) && count > 0 && isScheduleValid && !preview.isFetching;

  const send = useMutation({
    mutationFn: () =>
      broadcastService.create({
        ...sent,
        channel,
        title: isNotification ? title.trim() : undefined,
        message: message.trim(),
        viaApp,
        // A notification lives in the app only; SMS belongs to the Support-chat message.
        viaSms: isNotification ? false : viaSms,
        scheduledAt: scheduleDate ? scheduleDate.toISOString() : undefined,
      }),
    onSuccess: (created) => {
      toast.success(when === 'NOW' ? `Sending to ${created.recipientCount} people.` : `It goes to ${created.recipientCount} people at ${dateTime(created.scheduledAt)}.`);
      setIsConfirming(false);
      setTitle('');
      setMessage('');
      void queryClient.invalidateQueries({ queryKey: ['broadcasts', adminId] });
      onSent();
    },
    onError: (error) => toast.error(apiError(error, 'It could not be sent.')),
  });

  return (
    <div>
      <BroadcastAudienceStep audience={audience} onChange={(next) => setAudience((current) => ({ ...current, ...next }))} preview={preview} count={count} />

      <section className="mt-[24px]">
        <p className={stepLabelClass}>2 · What you send</p>
        {isNotification && (
          <>
            <input
              value={title}
              onChange={(event) => setTitle(event.target.value.slice(0, MAX_TITLE))}
              placeholder="Title, e.g. 20% off AC servicing this week"
              className={`${inputClass} mt-[10px] h-[40px]`}
            />
            <p className={`text-right ${bodyClass}`}>
              {title.length}/{MAX_TITLE}
            </p>
          </>
        )}
        <textarea
          value={message}
          onChange={(event) => setMessage(event.target.value.slice(0, MAX_MESSAGE))}
          rows={5}
          placeholder={isNotification ? 'What shows under the title' : 'e.g. 20% off AC servicing this week!'}
          className={`${inputClass} ${isNotification ? 'mt-[2px]' : 'mt-[10px]'} resize-y py-[10px] leading-relaxed`}
        />
        <p className={`text-right ${bodyClass}`}>
          {message.length}/{MAX_MESSAGE}
        </p>

        <div className="mt-[6px] overflow-hidden rounded-[16px] border border-line">
          <Choice
            checked={viaApp}
            onChange={setViaApp}
            title={isNotification ? 'In the app (notifications)' : 'In the app (Support chat)'}
            note={isNotification ? 'It waits unread under their bell, with a popup if their app is open.' : 'It sits in their Support chat, with a notification.'}
          />
          {!isNotification && (
            <Choice checked={viaSms} onChange={setViaSms} title="SMS to their mobile" note="No SMS gateway yet. Choosing it records it; no SMS goes out." noteClassName="text-[#b7791f]" isSecond />
          )}
        </div>
      </section>

      <section className="mt-[24px]">
        <p className={stepLabelClass}>3 · When</p>
        {isMoment ? (
          <p className={`mt-[10px] ${bodyClass}`}>It goes out now. Who is online or logged out is true this minute, so that list cannot wait for a set time.</p>
        ) : (
          <>
            <ChipRow chips={WHEN} activeId={when} onSelect={setWhenChoice} label="When" rowClassName="px-0 pb-[2px] pt-[10px]" />
            {when === 'LATER' && (
              <input type="datetime-local" value={scheduledAt} min={toLocalInput(new Date(nowMs))} onChange={(event) => setScheduledAt(event.target.value)} className={`${inputClass} mt-[10px] h-[40px]`} />
            )}
            {when === 'LATER' && !isScheduleValid && <p className="mt-[6px] text-[13px] font-normal text-[#d64545]">Choose a time in the future.</p>}
          </>
        )}
      </section>

      {/* Pinned to the foot of the panel: however long the form grows, the send button is in the same place. */}
      <div className="sticky bottom-0 -mx-[20px] -mb-[20px] mt-[24px] border-t border-line bg-white px-[20px] pb-[20px] pt-[14px]">
        {isConfirming ? (
          <>
            <p className={leadClass}>{when === 'NOW' ? `Send to ${count} people now?` : `Send to ${count} people at ${scheduleDate ? dateTime(scheduleDate.toISOString()) : ''}?`}</p>
            <p className={`mt-[6px] ${bodyClass}`}>A sent message cannot be taken back. A scheduled one can be cancelled before it goes out.</p>
            <div className="mt-[12px] flex max-w-[400px] gap-[8px]">
              <button type="button" disabled={send.isPending} onClick={() => setIsConfirming(false)} className="h-[40px] flex-1 cursor-pointer rounded-[10px] border border-chip bg-white text-[14px] font-semibold text-ink disabled:opacity-50">
                No
              </button>
              <button type="button" disabled={send.isPending} onClick={() => send.mutate()} className="h-[40px] flex-1 cursor-pointer rounded-[10px] bg-primary text-[14px] font-semibold text-white disabled:bg-primary-disabled">
                {send.isPending ? 'Sending...' : 'Yes, send it'}
              </button>
            </div>
          </>
        ) : (
          <div className="flex max-w-[400px] items-center gap-[12px]">
            <button
              type="button"
              disabled={!canSend}
              onClick={() => setIsConfirming(true)}
              className="h-[40px] shrink-0 cursor-pointer rounded-[10px] bg-primary px-[20px] text-[14px] font-semibold text-white disabled:cursor-not-allowed disabled:bg-primary-disabled"
            >
              {when === 'NOW' ? 'Send' : 'Schedule it'}
            </button>
            <p className={`min-w-0 flex-1 truncate ${bodyClass}`}>{count > 0 ? `To ${count} ${count === 1 ? 'person' : 'people'}` : 'Nobody matches this yet'}</p>
          </div>
        )}
      </div>
    </div>
  );
}

function Choice({
  checked,
  onChange,
  title,
  note,
  noteClassName = 'text-muted',
  isSecond = false,
}: {
  checked: boolean;
  onChange: (value: boolean) => void;
  title: string;
  note: string;
  noteClassName?: string;
  isSecond?: boolean;
}) {
  return (
    <label className={`flex cursor-pointer items-start gap-[10px] bg-white p-[14px] ${isSecond ? 'border-t border-line' : ''}`}>
      <input type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)} className="mt-[1px] size-[18px] shrink-0 cursor-pointer accent-primary" />
      <span className="min-w-0">
        <span className="block text-[13px] font-semibold text-ink">{title}</span>
        <span className={`mt-[2px] block text-[13px] font-normal leading-relaxed ${noteClassName}`}>{note}</span>
      </span>
    </label>
  );
}
