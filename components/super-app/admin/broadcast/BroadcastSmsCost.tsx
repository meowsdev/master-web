'use client';

import { BroadcastSmsPlan } from '@/services/broadcast.service';
import { bodyClass, leadClass, stepLabelClass } from './broadcast-options';
import { useT } from '@/lib/i18n';

/*
 * What an SMS broadcast costs, shown before a single SMS goes out (owner, 2026-12-19): how many people get it, how,
 * how many SMS that really is, what it costs, what is left in the gateway, and what the send would leave behind.
 *
 * One white panel cut into cells by hairlines, not four framed cards: data never wears the brand gradient.
 */

const taka = (amount: number) => `Tk ${amount.toLocaleString('en-GB', { maximumFractionDigits: 2 })}`;

function Cell({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <div className="bg-white px-[12px] py-[10px]">
      <p className="text-[12px] font-normal text-muted">{label}</p>
      <p className="mt-[2px] text-[15px] font-semibold tracking-[-0.2px] text-ink">{value}</p>
      {note && <p className="mt-[2px] text-[12px] font-normal text-muted">{note}</p>}
    </div>
  );
}

/** The blockers, in the same words the server used. Shown wherever SMS is chosen, never only behind a button. */
function Blockers({ lines }: { lines: string[] }) {
  const t = useT();
  if (lines.length === 0) return null;
  return (
    <div className="mt-[10px] rounded-[10px] bg-[#fdecec] px-[12px] py-[10px]">
      <p className="text-[15px] font-semibold leading-snug tracking-[-0.2px] text-[#d64545]">{t('SMS cannot go out')}</p>
      {lines.map((line) => (
        <p key={line} className="mt-[4px] text-[13px] font-normal leading-relaxed text-[#d64545]">
          {line}
        </p>
      ))}
    </div>
  );
}

/**
 * The three numbers the admin asked to see at a glance while writing (owner, 2026-12-19): how many SMS this send
 * uses, what the gateway holds, and how many SMS are left once it has gone. With the reason underneath whenever
 * SMS cannot go out, so a disabled Send button is never a mystery.
 */
export function BroadcastSmsSummary({ plan, isLoading }: { plan: BroadcastSmsPlan | null; isLoading: boolean }) {
  const t = useT();
  if (isLoading)
    return (
      <section className="mt-[10px] max-w-[560px]">
        <p className={bodyClass}>{t('Working out the cost...')}</p>
      </section>
    );
  if (!plan)
    return (
      <section className="mt-[10px] max-w-[560px]">
        <p className={bodyClass}>{t('Write the message to see what it costs.')}</p>
      </section>
    );

  const smsLeftAfter = plan.balanceAfter === null || plan.costPerSms <= 0 ? null : Math.floor(plan.balanceAfter / plan.costPerSms);
  return (
    <section className="mt-[10px] max-w-[560px]">
      <div className="grid grid-cols-3 gap-px overflow-hidden rounded-[12px] border border-line bg-line">
        <Cell label={t('Going now')} value={`${plan.totalSms} SMS`} note={plan.recipients === 0 ? 'nobody' : `${plan.recipients} ${plan.recipients === 1 ? 'person' : 'people'}, ${taka(plan.totalCost)}`} />
        <Cell label={t('Balance')} value={plan.balance === null ? 'Unknown' : taka(plan.balance)} note={plan.balance === null ? (plan.balanceError ?? undefined) : `about ${plan.affordableSms} SMS`} />
        <Cell label={t('Left after this')} value={smsLeftAfter === null ? 'Unknown' : `${smsLeftAfter} SMS`} note={plan.balanceAfter === null ? undefined : taka(plan.balanceAfter)} />
      </div>
      <Blockers lines={plan.blockers} />
    </section>
  );
}

export function BroadcastSmsCost({ plan, appCount, isLoading }: { plan: BroadcastSmsPlan | null; appCount: number; isLoading: boolean }) {
  const t = useT();
  if (isLoading)
    return (
      <section className="mt-[16px] max-w-[560px]">
        <p className={bodyClass}>{t('Working out the cost...')}</p>
      </section>
    );
  if (!plan) return null;

  return (
    <section className="mt-[16px] max-w-[560px]">
      <p className={stepLabelClass}>{t('What this send costs')}</p>

      <div className="mt-[10px] grid grid-cols-2 gap-px overflow-hidden rounded-[12px] border border-line bg-line">
        <Cell label={t('Get it in the app')} value={`${appCount}`} note={appCount === 0 ? t('App sending is off') : t('Support chat, free')} />
        <Cell label={t('Get an SMS')} value={`${plan.recipients}`} note={`${plan.segmentsPerMessage} SMS each${plan.isUnicode ? ' (Bangla)' : ''}`} />
        <Cell label={t('SMS charged for')} value={`${plan.totalSms}`} note={`at ${taka(plan.costPerSms)} each`} />
        <Cell label={t('Total cost')} value={taka(plan.totalCost)} />
      </div>

      <div className="mt-[10px] grid grid-cols-2 gap-px overflow-hidden rounded-[12px] border border-line bg-line">
        <Cell
          label={`${t('Balance now')}${plan.balanceAccount ? ` (${t('account')} ${plan.balanceAccount})` : ''}`}
          value={plan.balance === null ? t('Unknown') : taka(plan.balance)}
          note={plan.balance === null ? (plan.balanceError ?? undefined) : `${t('about')} ${plan.affordableSms} SMS`}
        />
        <Cell label={t('Left after this')} value={plan.balanceAfter === null ? 'Unknown' : taka(plan.balanceAfter)} note={`floor ${taka(plan.minBalance)}`} />
      </div>

      {plan.notInTestList > 0 && (
        <p className="mt-[10px] rounded-[10px] bg-[#fff4e5] px-[12px] py-[8px] text-[13px] font-normal leading-relaxed text-[#b7791f]">
          {plan.notInTestList} {plan.notInTestList === 1 ? t('person is') : t('people are')} left out: the server is still limited to its test numbers.
        </p>
      )}
      {plan.invalidNumbers > 0 && <p className={`mt-[6px] ${bodyClass}`}>{plan.invalidNumbers} number(s) are not valid mobile numbers.</p>}

      <Blockers lines={plan.blockers} />
      {plan.canSend && <p className={`mt-[10px] ${leadClass}`}>{taka(plan.totalCost)} will be taken from the balance.</p>}
    </section>
  );
}
