'use client';

import { useState } from 'react';
import { useSetPartnerCommission, useSetPartnerOwnOrderCharge } from '@/hooks/useAdminMember';
import { Fact, Section } from './MemberParts';
import { useT } from '@/lib/i18n';

const inputClass = 'h-[40px] w-full rounded-[8px] border border-line bg-white px-[10px] text-[14px] font-medium text-ink outline-none focus:border-primary';
const saveButtonClass =
  'h-[40px] cursor-pointer rounded-[10px] bg-primary px-[16px] text-[14px] font-semibold text-white hover:bg-primary/90 disabled:cursor-not-allowed disabled:bg-primary-disabled';

const isPercent = (text: string) => text.trim() !== '' && Number.isFinite(Number(text)) && Number(text) >= 0 && Number(text) <= 100;

interface PartnerCommissionControlProps {
  adminId: string;
  memberId: string;
  /** Orders from the platform (clients, dispatch): their own rate or the global one. */
  commissionRate: number;
  /** false = the global rate applies (no own rate set). */
  commissionIsCustom: boolean;
  globalCommissionRate: number;
  /** Orders this partner creates themselves; null = the global rule. */
  ownOrderChargeRate: number | null;
  /** The global rule for partner-created orders right now. */
  globalOwnOrderChargeRate: number;
  canChange: boolean;
}

/*
 * The platform's share of this partner's work, two kinds of order:
 * - orders from the platform: this partner's commission;
 * - orders they create themselves (Partner created): their own charge, or the global rule while none is set.
 * Every staff member who opens the panel sees both; only an admin changes them. New orders only: orders the
 * partner already has keep their percent.
 */
export function PartnerCommissionControl({ adminId, memberId, commissionRate, commissionIsCustom, globalCommissionRate, ownOrderChargeRate, globalOwnOrderChargeRate, canChange }: PartnerCommissionControlProps) {
  const t = useT();
  const saveCommission = useSetPartnerCommission(adminId, memberId);
  const saveOwnCharge = useSetPartnerOwnOrderCharge(adminId, memberId);
  // null = no edit yet, so the box shows the saved percent.
  const [commissionDraft, setCommissionDraft] = useState<string | null>(null);
  const [ownDraft, setOwnDraft] = useState<string | null>(null);
  // Empty box = the global rate; it shows the partner's own rate when they have one.
  const commissionText = commissionDraft ?? (commissionIsCustom ? String(commissionRate) : '');
  const ownText = ownDraft ?? (ownOrderChargeRate === null ? '' : String(ownOrderChargeRate));
  const usesGlobal = ownOrderChargeRate === null;
  const effectiveOwn = usesGlobal ? globalOwnOrderChargeRate : ownOrderChargeRate;

  return (
    <Section title={t('Commission')}>
      <Fact label={t('Platform orders')}>
        {commissionRate}% of each job {!commissionIsCustom && <span className="font-medium text-muted">(global)</span>}
      </Fact>
      <Fact label={t('Partner created orders')}>
        {effectiveOwn}% {usesGlobal && <span className="font-medium text-muted">(global)</span>}
      </Fact>

      {canChange && (
        <>
          {/* 1. Orders the platform sends this partner. */}
          <p className="mb-[6px] mt-[14px] text-[13px] font-semibold text-ink">{t('Commission on platform orders (%)')}</p>
          <input
            type="number"
            inputMode="decimal"
            min={0}
            max={100}
            step={0.5}
            value={commissionText}
            placeholder={`Empty = the global rate (${globalCommissionRate}%)`}
            onChange={(event) => setCommissionDraft(event.target.value)}
            className={inputClass}
            aria-label={t('Commission on platform orders')}
          />
          {commissionText.trim() !== '' && !isPercent(commissionText) && <p className="mt-[6px] text-[13px] font-medium text-[#d64545]">{t('Write a number between 0 and 100, or leave it empty.')}</p>}
          <p className="mt-[6px] text-[12px] font-medium text-muted">Orders this partner gets from a client or from the platform. Left empty, the global rate applies (now {globalCommissionRate}%).</p>
          <div className="mt-[10px] flex flex-wrap gap-[8px]">
            <button
              type="button"
              disabled={
                saveCommission.isPending ||
                (commissionText.trim() === '' ? !commissionIsCustom : !isPercent(commissionText) || (commissionIsCustom && Number(commissionText) === commissionRate))
              }
              onClick={() => saveCommission.mutate(commissionText.trim() === '' ? null : Number(commissionText), { onSuccess: () => setCommissionDraft(null) })}
              className={saveButtonClass}
            >
              {saveCommission.isPending ? t('Saving...') : t('Save')}
            </button>
            {commissionIsCustom && (
              <button
                type="button"
                disabled={saveCommission.isPending}
                onClick={() => saveCommission.mutate(null, { onSuccess: () => setCommissionDraft(null) })}
                className="h-[40px] cursor-pointer rounded-[10px] border border-chip bg-white px-[16px] text-[14px] font-semibold text-ink hover:bg-surface disabled:opacity-50"
              >
                {t('Back to the global rate')}
              </button>
            )}
          </div>

          {/* 2. Orders the partner brings in themselves. Empty = the global rule. */}
          <div className="mt-[18px] border-t border-line pt-[14px]">
            <p className="mb-[6px] text-[13px] font-semibold text-ink">{t('Charge on orders they bring in (%) · Partner created')}</p>
            <input
              type="number"
              inputMode="decimal"
              min={0}
              max={100}
              step={0.5}
              value={ownText}
              placeholder={`Empty = the global rule (${globalOwnOrderChargeRate}%)`}
              onChange={(event) => setOwnDraft(event.target.value)}
              className={inputClass}
              aria-label={t('Charge on partner-created orders')}
            />
            {ownText.trim() !== '' && !isPercent(ownText) && <p className="mt-[6px] text-[13px] font-medium text-[#d64545]">{t('Write a number between 0 and 100, or leave it empty.')}</p>}
            <p className="mt-[6px] text-[12px] font-medium text-muted">
              It only applies to orders the partner creates themselves. Left empty, the same global rule applies to everyone (now {globalOwnOrderChargeRate}%).
            </p>
            <div className="mt-[10px] flex flex-wrap gap-[8px]">
              <button
                type="button"
                disabled={
                  saveOwnCharge.isPending ||
                  (ownText.trim() === '' ? usesGlobal : !isPercent(ownText) || Number(ownText) === ownOrderChargeRate)
                }
                onClick={() => saveOwnCharge.mutate(ownText.trim() === '' ? null : Number(ownText), { onSuccess: () => setOwnDraft(null) })}
                className={saveButtonClass}
              >
                {saveOwnCharge.isPending ? t('Saving...') : t('Save')}
              </button>
              {!usesGlobal && (
                <button
                  type="button"
                  disabled={saveOwnCharge.isPending}
                  onClick={() => saveOwnCharge.mutate(null, { onSuccess: () => setOwnDraft(null) })}
                  className="h-[40px] cursor-pointer rounded-[10px] border border-chip bg-white px-[16px] text-[14px] font-semibold text-ink hover:bg-surface disabled:opacity-50"
                >
                  {t('Back to the global rule')}
                </button>
              )}
            </div>
          </div>

          <p className="mt-[12px] text-[12px] font-medium text-muted">{t('It only applies to new orders; this partner&apos;s running orders keep the old rate.')}</p>
        </>
      )}
    </Section>
  );
}
