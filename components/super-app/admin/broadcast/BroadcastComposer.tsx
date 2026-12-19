'use client';

import { useEffect, useMemo, useState } from 'react';
import { translate, useT } from '@/lib/i18n';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { fieldControlClass } from '@/components/modals/place-order/OrderField';
import { BroadcastAudience, BroadcastAudienceRole, BroadcastChannel, broadcastService } from '@/services/broadcast.service';
import { ChipRow } from '../../ChipRow';
import { BroadcastAudienceStep } from './BroadcastAudienceStep';
import { BroadcastSmsCost, BroadcastSmsSummary } from './BroadcastSmsCost';
import { MAX_MESSAGE, MAX_TITLE, WHEN, apiError, bodyClass, dateTime, leadClass, stepLabelClass, toLocalInput, useDebounced } from './broadcast-options';

const inputClass = `${fieldControlClass} w-full rounded-[10px] border border-line px-[12px]`;

/*
 * Admin: one notice or offer to many people, in three steps the panel reads top to bottom — who gets it, what it
 * says, when it goes out — with the send bar pinned at the bottom so it is never scrolled away (owner, 2026-12-19).
 */
export function BroadcastComposer({ adminId, channel, initialRole, onSent }: { adminId: string; channel: BroadcastChannel; initialRole: BroadcastAudienceRole; onSent: () => void }) {
  const t = useT();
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

  // What the SMS half would cost. Asked only while SMS is chosen and there are words to send; the balance behind it
  // is cached for a minute on the server, so typing the audience does not call the gateway over and over.
  const debouncedMessage = useDebounced(message.trim());
  const smsPlan = useQuery({
    queryKey: ['broadcast-sms-plan', adminId, debouncedAudience, debouncedMessage],
    queryFn: () => broadcastService.smsPlan({ ...debouncedAudience, channel, message: debouncedMessage, viaApp, viaSms: true }),
    enabled: !isNotification && viaSms && debouncedMessage.length > 0,
  });
  const plan = smsPlan.data?.sms ?? null;
  // Nothing is sent by SMS until the server says it may: the same rules it enforces when the broadcast is created.
  const isSmsBlocked = viaSms && !isNotification && (plan === null || !plan.canSend);

  const count = audience.pickMode === 'SELECTED' && !audience.includeIds?.length ? 0 : (preview.data?.count ?? 0);
  const scheduleDate = when === 'LATER' ? new Date(scheduledAt) : null;
  const isScheduleValid = when === 'NOW' || (scheduleDate !== null && !Number.isNaN(scheduleDate.getTime()) && scheduleDate.getTime() > nowMs);
  /**
   * Why Send is off, in one line. A button that is simply grey and silent is a dead end: the admin cannot reach the
   * confirmation popup to read the reason, so the reason has to sit beside the button itself.
   */
  const sendBlockReason =
    message.trim().length === 0
      ? t('Write the message first.')
      : isNotification && title.trim().length === 0
        ? t('Write the title first.')
        : !viaApp && !viaSms
          ? t('Choose how it goes out: app or SMS.')
          : count === 0
            ? t('Nobody matches this selection.')
            : !isScheduleValid
              ? t('Choose a time in the future.')
              : viaSms && smsPlan.isFetching
                ? t('Working out the SMS cost...')
                : isSmsBlocked && !viaApp
                  ? (plan?.blockers[0] ?? t('SMS cannot go out right now.'))
                  : null;

  const canSend =
    message.trim().length > 0 &&
    (!isNotification || title.trim().length > 0) &&
    (viaApp || viaSms) &&
    count > 0 &&
    isScheduleValid &&
    !preview.isFetching &&
    // SMS costs money: it may not be sent while the server's own check says no (no balance, message too long...).
    !(isSmsBlocked && !viaApp) &&
    !(viaSms && smsPlan.isFetching);

  const send = useMutation({
    mutationFn: () =>
      broadcastService.create({
        ...sent,
        channel,
        title: isNotification ? title.trim() : undefined,
        message: message.trim(),
        viaApp,
        // A notification lives in the app only; SMS belongs to the Support-chat message.
        viaSms: isNotification ? false : viaSms && !isSmsBlocked,
        // The admin saw the cost and pressed OK; without it the server refuses to charge for any SMS.
        smsConfirmed: viaSms && !isSmsBlocked,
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
    onError: (error) => toast.error(apiError(error, translate('It could not be sent.'))),
  });

  return (
    <div>
      <BroadcastAudienceStep audience={audience} onChange={(next) => setAudience((current) => ({ ...current, ...next }))} preview={preview} count={count} />

      <section className="mt-[24px]">
        <p className={stepLabelClass}>{t('2 · What you send')}</p>
        {isNotification && (
          <>
            <input
              value={title}
              onChange={(event) => setTitle(event.target.value.slice(0, MAX_TITLE))}
              placeholder={t('Title, e.g. 20% off AC servicing this week')}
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
          placeholder={isNotification ? t('What shows under the title') : t('e.g. 20% off AC servicing this week!')}
          className={`${inputClass} ${isNotification ? 'mt-[2px]' : 'mt-[10px]'} resize-y py-[10px] leading-relaxed`}
        />
        <p className={`text-right ${bodyClass}`}>
          {message.length}/{MAX_MESSAGE}
        </p>

        <div className="mt-[6px] overflow-hidden rounded-[16px] border border-line">
          <Choice
            checked={viaApp}
            onChange={setViaApp}
            title={isNotification ? t('In the app (notifications)') : t('In the app (Support chat)')}
            note={isNotification ? t('It waits unread under their bell, with a popup if their app is open.') : t('It sits in their Support chat, with a notification.')}
          />
          {!isNotification && (
            <Choice
              checked={viaSms}
              onChange={setViaSms}
              title={t('SMS to their mobile')}
              note={
                !viaSms
                  ? t('Costs money. You see the full cost before anything goes out.')
                  : plan === null
                    ? t('Write the message to see what it costs.')
                    : plan.balance === null
                      ? t('The gateway balance could not be read.')
                      : `${t('Balance Tk')} ${plan.balance} - ${t('about')} ${plan.affordableSms} ${t('SMS left.')}`
              }
              noteClassName={viaSms ? undefined : 'text-[#b7791f]'}
              isSecond
            />
          )}
        </div>
        {/* How many SMS go now, what is in the gateway, what is left after - and why it cannot go, if it cannot. */}
        {viaSms && !isNotification && <BroadcastSmsSummary plan={plan} isLoading={smsPlan.isFetching} />}
      </section>

      <section className="mt-[24px]">
        <p className={stepLabelClass}>{t('3 · When')}</p>
        {isMoment ? (
          <p className={`mt-[10px] ${bodyClass}`}>{t('It goes out now. Who is online or logged out is true this minute, so that list cannot wait for a set time.')}</p>
        ) : (
          <>
            <ChipRow chips={WHEN} activeId={when} onSelect={setWhenChoice} label={t('When')} rowClassName="px-0 pb-[2px] pt-[10px]" />
            {when === 'LATER' && (
              <input type="datetime-local" value={scheduledAt} min={toLocalInput(new Date(nowMs))} onChange={(event) => setScheduledAt(event.target.value)} className={`${inputClass} mt-[10px] h-[40px]`} />
            )}
            {when === 'LATER' && !isScheduleValid && <p className="mt-[6px] text-[13px] font-normal text-[#d64545]">{t('Choose a time in the future.')}</p>}
          </>
        )}
      </section>

      {/* Pinned to the foot of the panel: however long the form grows, the send button is in the same place. */}
      <div className="sticky bottom-0 -mx-[20px] -mb-[20px] mt-[24px] border-t border-line bg-white px-[20px] pb-[20px] pt-[14px]">
        {isConfirming ? (
          <>
            <p className={leadClass}>{when === 'NOW' ? `Send to ${count} people now?` : `Send to ${count} people at ${scheduleDate ? dateTime(scheduleDate.toISOString()) : ''}?`}</p>
            <p className={`mt-[6px] ${bodyClass}`}>{t('A sent message cannot be taken back. A scheduled one can be cancelled before it goes out.')}</p>
            {/* The money, worked out by the server, before a single SMS is charged for (owner, 2026-12-19). */}
            {viaSms && !isNotification && <BroadcastSmsCost plan={plan} appCount={viaApp ? count : 0} isLoading={smsPlan.isFetching} />}
            <div className="mt-[16px] flex max-w-[400px] gap-[8px]">
              <button type="button" disabled={send.isPending} onClick={() => setIsConfirming(false)} className="h-[40px] flex-1 cursor-pointer rounded-[10px] border border-chip bg-white text-[14px] font-semibold text-ink disabled:opacity-50">
                No
              </button>
              <button
                type="button"
                disabled={send.isPending || (isSmsBlocked && !viaApp) || (viaSms && smsPlan.isFetching)}
                onClick={() => send.mutate()}
                className="h-[40px] flex-1 cursor-pointer rounded-[10px] bg-primary text-[14px] font-semibold text-white disabled:bg-primary-disabled"
              >
                {send.isPending ? t('Sending...') : isSmsBlocked && viaApp ? t('Send in the app only') : t('Yes, send it')}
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
              {when === 'NOW' ? t('Send') : t('Schedule it')}
            </button>
            <p className={`min-w-0 flex-1 ${sendBlockReason ? 'text-[13px] font-normal leading-relaxed text-[#d64545]' : `truncate ${bodyClass}`}`}>
              {sendBlockReason ?? `To ${count} ${count === 1 ? 'person' : 'people'}`}
            </p>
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
