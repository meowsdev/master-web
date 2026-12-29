'use client';

import { useState } from 'react';
import { useT } from '@/lib/i18n';
import { SidePanelShell } from '@/components/modals/SidePanelShell';
import { fieldControlClass } from '@/components/modals/place-order/OrderField';
import { useOrderRevision } from '@/hooks/useOrderRevision';
import { DEFAULT_DIGITAL_REVISIONS } from '@/lib/revision';
import { Order } from '@/types/order.types';

/*
 * More free revisions on one digital order (owner, 2026-12-29): a counselor or an admin settles a disagreement by
 * giving the client another round or two. Only this order changes -- the package option keeps its own number --
 * and it only ever goes up, so nothing the client was already promised can be taken back here.
 */
export function RevisionAllowancePanel({ order, onClose }: { order: Order; onClose: () => void }) {
  const t = useT();
  const current = order.revisionsAllowed ?? DEFAULT_DIGITAL_REVISIONS;
  const [allowance, setAllowance] = useState(String(current + 1));
  const [reason, setReason] = useState('');
  const { setAllowance: save } = useOrderRevision(order.id);
  const wanted = Number(allowance);
  const isReady = wanted > current && wanted <= 20 && reason.trim().length >= 5 && !save.isPending;

  return (
    <SidePanelShell title={t('Add free revisions')} onClose={onClose}>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          save.mutate({ allowance: wanted, reason: reason.trim() }, { onSuccess: onClose });
        }}
      >
        <p className="text-[13px] font-medium leading-relaxed text-muted">
          {t('Only this order changes. The package keeps its own number, and it can only go up.')}
        </p>

        <p className="mt-[16px] text-[13px] font-semibold uppercase tracking-[0.5px] text-muted">{t('Now')}</p>
        <p className="mt-[6px] text-[15px] font-semibold leading-snug tracking-[-0.2px] text-ink">
          {`${current.toLocaleString('en-GB')} ${t('free revisions')} · ${(order.revisionsUsed ?? 0).toLocaleString('en-GB')} ${t('used')}`}
        </p>

        <p className="mb-[6px] mt-[24px] text-[14px] font-semibold text-ink">{t('New number')}</p>
        <div className="rounded-[10px] border border-line bg-white px-[12px] py-[8px]">
          <input
            inputMode="numeric"
            value={allowance}
            onChange={(event) => setAllowance(event.target.value.replace(/\D/g, '').slice(0, 2))}
            aria-label={t('New number')}
            className={fieldControlClass}
          />
        </div>

        <p className="mb-[6px] mt-[16px] text-[14px] font-semibold text-ink">{t('Why')}</p>
        <div className="rounded-[10px] border border-line bg-white px-[12px] py-[8px]">
          <textarea
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            rows={3}
            maxLength={300}
            placeholder={t('e.g. the client and the partner agreed on two more rounds')}
            className={`${fieldControlClass} resize-none`}
          />
        </div>

        <div className="mt-[24px] flex justify-center">
          <button
            type="submit"
            disabled={!isReady}
            className="cursor-pointer rounded-[8px] bg-primary px-[20px] py-[8px] text-[14px] font-semibold text-white transition-colors hover:bg-primary/90 disabled:cursor-not-allowed disabled:bg-primary-disabled"
          >
            {save.isPending ? t('Saving...') : t('Add free revisions')}
          </button>
        </div>
      </form>
    </SidePanelShell>
  );
}
