'use client';

import { useState } from 'react';
import { useDueReminder } from '../dues/DuesSidebar';
import { defaultDueMessage, partnerBalanceLabel } from '../dues/partner-balance';
import { useT } from '@/lib/i18n';

interface PartnerBalanceReminderProps {
  /** The staff member looking: the dues query is kept per viewer. */
  staffId: string;
  /** The partner profile id a reminder is sent against. */
  partnerId: string;
  /** Below zero is their due to the platform. */
  walletBalance: number;
}

/*
 * A partner's money at the top of their details panel, for staff who may handle dues (owner, 2026-12-17): what the
 * wallet holds, and — when they owe — a Reminder button. The button opens the same words the system sends by itself,
 * ready to read, change or send. It goes into the partner's Support chat and pops up in their open app, exactly as a
 * reminder from the dues list does.
 *
 * Two pieces in one fragment: the amount sits in the header row, the writing box wraps onto its own line under it
 * (the header is a wrapping flex row).
 */
export function PartnerBalanceReminder({ staffId, partnerId, walletBalance }: PartnerBalanceReminderProps) {
  const t = useT();
  const balance = partnerBalanceLabel(walletBalance);
  const remind = useDueReminder(staffId);
  const [message, setMessage] = useState<string | null>(null);
  const standardMessage = defaultDueMessage(balance.dueAmount);
  const text = message ?? standardMessage;

  const send = () => {
    const own = text.trim();
    // Unchanged words: the backend writes its own standard reminder. Changed: the amount is added under them.
    remind.mutate(
      { partnerIds: [partnerId], ...(own && own !== standardMessage ? { message: own } : {}) },
      { onSuccess: () => setMessage(null) },
    );
  };

  return (
    <>
      <div className="shrink-0 self-start text-right">
        <p className="text-[12px] font-medium text-muted">{balance.dueAmount > 0 ? t('Owes the platform') : t('Balance')}</p>
        <p className={`text-[16px] font-semibold tracking-[-0.3px] ${balance.className}`}>{balance.text}</p>
        {balance.dueAmount > 0 && message === null && (
          <button
            type="button"
            onClick={() => setMessage(standardMessage)}
            className="mt-[6px] h-[32px] cursor-pointer rounded-[10px] border border-chip bg-white px-[12px] text-[13px] font-semibold text-ink hover:bg-surface"
          >
            {t('Reminder')}
          </button>
        )}
      </div>

      {message !== null && (
        <div className="w-full basis-full">
          <textarea
            value={text}
            onChange={(event) => setMessage(event.target.value)}
            maxLength={500}
            rows={4}
            aria-label={t('Due reminder message')}
            className="w-full rounded-[8px] border border-line bg-white p-[10px] text-[14px] font-medium text-ink outline-none focus:border-primary"
          />
          <p className="mt-[4px] text-[12px] font-medium text-muted">{t('It goes to their Support chat, and they see it at once if the app is open.')}</p>
          <div className="mt-[8px] flex gap-[8px]">
            <button
              type="button"
              disabled={remind.isPending || text.trim() === ''}
              onClick={send}
              className="h-[40px] cursor-pointer rounded-[10px] bg-primary px-[16px] text-[14px] font-semibold text-white hover:bg-primary/90 disabled:cursor-not-allowed disabled:bg-primary-disabled"
            >
              {remind.isPending ? t('Sending...') : t('Send')}
            </button>
            <button
              type="button"
              onClick={() => setMessage(null)}
              className="h-[40px] cursor-pointer rounded-[10px] border border-chip bg-white px-[16px] text-[14px] font-semibold text-ink hover:bg-surface"
            >
              {t('Discard')}
            </button>
          </div>
        </div>
      )}
    </>
  );
}
