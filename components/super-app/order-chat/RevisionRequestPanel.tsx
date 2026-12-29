'use client';

import { useState } from 'react';
import { useT } from '@/lib/i18n';
import { SidePanelShell } from '@/components/modals/SidePanelShell';
import { fieldControlClass } from '@/components/modals/place-order/OrderField';
import { useOrderRevision } from '@/hooks/useOrderRevision';
import { freeRevisionsLeft, REVISION_WINDOW_DAYS } from '@/lib/revision';
import { isDigital } from '@/lib/digital-order';
import { workExamples } from '@/lib/work-examples';
import { Order } from '@/types/order.types';

/* "Send for revision": what is wrong, in a right-hand panel. Used by the client and by an admin. */
export function RevisionRequestPanel({ order, onClose }: { order: Order; onClose: () => void }) {
  const t = useT();
  const [issue, setIssue] = useState('');
  const { request } = useOrderRevision(order.id);
  /*
   * What the panel says has to fit the work (owner, 2026-12-29). A logo is not under a 7-day service warranty and
   * it never stopped cooling: digital work goes back to the partner to be redone, free of charge, and its example
   * comes from the same one place as every other form's (lib/work-examples.ts).
   */
  const isDigitalWork = isDigital(order);
  const left = freeRevisionsLeft(order);
  const isReady = issue.trim().length >= 5 && !request.isPending && left !== 0;

  return (
    <SidePanelShell title={t('Send for revision')} onClose={onClose}>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          request.mutate(issue.trim(), { onSuccess: onClose });
        }}
      >
        <p className="text-[13px] font-medium leading-relaxed text-muted">
          {isDigitalWork ? (
            t('The work goes back to the partner to be done again. There is no new charge for it.')
          ) : (
            <>
              {t('Inside the')} {REVISION_WINDOW_DAYS.toLocaleString('en-GB')}
              {t('-day service warranty the order goes back to the partner (re-touch / re-work). There is no new charge for it.')}
            </>
          )}
        </p>

        {/* How many of the rounds the client bought are left (owner, 2026-12-29). Both sides see the same number. */}
        {left !== null && (
          <p className="mt-[10px] text-[13px] font-semibold text-ink">
            {`${t('Free revisions left')}: ${left.toLocaleString('en-GB')} / ${(order.revisionsAllowed ?? left).toLocaleString('en-GB')}`}
          </p>
        )}
        {left === 0 && (
          <p className="mt-[4px] text-[13px] font-normal leading-relaxed text-muted">
            {t('All the free revisions are used. Ask support for more and they can add them to this order.')}
          </p>
        )}

        <p className="mb-[6px] mt-[16px] text-[14px] font-semibold text-ink">{t('What is the problem?')}</p>
        <div className="rounded-[10px] border border-line bg-white px-[12px] py-[8px]">
          <textarea
            value={issue}
            onChange={(event) => setIssue(event.target.value)}
            rows={5}
            maxLength={1000}
            placeholder={t(workExamples(order).revisionIssue)}
            className={`${fieldControlClass} resize-none`}
          />
        </div>

        <div className="mt-[24px] flex justify-center">
          <button
            type="submit"
            disabled={!isReady}
            className="cursor-pointer rounded-[8px] bg-primary px-[20px] py-[8px] text-[14px] font-semibold text-white transition-colors hover:bg-primary/90 disabled:cursor-not-allowed disabled:bg-primary-disabled"
          >
            {request.isPending ? t('Sending...') : t('Send for revision')}
          </button>
        </div>
      </form>
    </SidePanelShell>
  );
}
