'use client';

import { useState } from 'react';
import { useT } from '@/lib/i18n';
import { SidePanelShell } from '@/components/modals/SidePanelShell';
import { fieldControlClass } from '@/components/modals/place-order/OrderField';
import { useOrderRevision } from '@/hooks/useOrderRevision';
import { REVISION_WINDOW_DAYS } from '@/lib/revision';
import { Order } from '@/types/order.types';

/* "Send for revision": what is wrong, in a right-hand panel. Used by the client and by an admin. */
export function RevisionRequestPanel({ order, onClose }: { order: Order; onClose: () => void }) {
  const t = useT();
  const [issue, setIssue] = useState('');
  const { request } = useOrderRevision(order.id);
  const isReady = issue.trim().length >= 5 && !request.isPending;

  return (
    <SidePanelShell title={t('Send for revision')} onClose={onClose}>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          request.mutate(issue.trim(), { onSuccess: onClose });
        }}
      >
        <p className="text-[13px] font-medium leading-relaxed text-muted">
          {t('Inside the')} {REVISION_WINDOW_DAYS.toLocaleString('en-GB')}{t('-day service warranty the order goes back to the partner (re-touch / re-work). There is no new charge for it.')}
        </p>

        <p className="mb-[6px] mt-[16px] text-[14px] font-semibold text-ink">{t('What is the problem?')}</p>
        <div className="rounded-[10px] border border-line bg-white px-[12px] py-[8px]">
          <textarea
            value={issue}
            onChange={(event) => setIssue(event.target.value)}
            rows={5}
            maxLength={1000}
            placeholder={t('e.g. the AC is not cooling again')}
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
