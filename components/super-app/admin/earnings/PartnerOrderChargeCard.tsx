'use client';

import { useState } from 'react';
import { translate, useT } from '@/lib/i18n';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { platformSettingsService, PartnerOrderCharge } from '@/services/platform-settings.service';

const QUERY_KEY = ['admin-partner-order-charge'];

/*
 * Admin only: the platform charge on orders a partner creates for their own client. One rule for every
 * partner, 10% unless changed. A change applies to new orders; running orders keep the percent they started with.
 */
export function PartnerOrderChargeCard() {
  const t = useT();
  const queryClient = useQueryClient();
  const { data, isLoading, isError } = useQuery({ queryKey: QUERY_KEY, queryFn: platformSettingsService.getPartnerOrderCharge });
  const save = useMutation({
    mutationFn: platformSettingsService.setPartnerOrderCharge,
    onSuccess: (saved) => {
      queryClient.setQueryData(QUERY_KEY, saved);
      toast.success(saved.enabled ? `${translate('Partner-made orders are charged')} ${saved.rate}%` : translate('Partner-made orders are not charged'));
    },
    onError: () => toast.error(translate('It could not be saved, try again.')),
  });

  if (isLoading) return null;
  if (isError || !data) return <p className="mt-[8px] text-[12px] font-medium text-[#d64545]">{t('The charge on partner orders could not be loaded.')}</p>;
  // Keyed by the saved value, so the % box starts from it again after every save.
  return <ChargeForm key={`${data.enabled}-${data.rate}`} saved={data} isSaving={save.isPending} onSave={(next) => save.mutate(next)} />;
}

function ChargeForm({ saved, isSaving, onSave }: { saved: PartnerOrderCharge; isSaving: boolean; onSave: (next: PartnerOrderCharge) => void }) {
  const t = useT();
  const [rateText, setRateText] = useState(String(saved.rate));
  const rate = Number(rateText);
  const isRateValid = rateText.trim() !== '' && Number.isFinite(rate) && rate >= 0 && rate <= 100;
  const isRateChanged = isRateValid && rate !== saved.rate;

  return (
    <div className="rounded-[12px] border border-line bg-white p-[14px]">
      <div className="flex items-center justify-between gap-[12px]">
        <span className="flex flex-col">
          <span className="text-[14px] font-semibold text-ink">{t('Charge on a partner&apos;s own orders')}</span>
          <span className="text-[12px] font-medium text-muted">{saved.enabled ? `${t('On')} · ${saved.rate}%` : t('Off · no charge')}</span>
        </span>
        <button
          type="button"
          role="switch"
          aria-checked={saved.enabled}
          disabled={isSaving}
          onClick={() => onSave({ enabled: !saved.enabled, rate: saved.rate })}
          className="relative h-[22px] w-[40px] shrink-0 cursor-pointer rounded-full transition-colors disabled:cursor-not-allowed disabled:opacity-50"
          title={saved.enabled ? t('Tap to turn the charge off') : t('Tap to turn the charge on')}
        >
          <span className={`absolute inset-0 rounded-full ${saved.enabled ? 'bg-primary' : 'bg-muted/40'}`} />
          <span className={`absolute top-[3px] size-[16px] rounded-full bg-white shadow transition-all ${saved.enabled ? 'left-[21px]' : 'left-[3px]'}`} />
        </button>
      </div>

      {saved.enabled && (
        <div className="mt-[12px] flex items-center gap-[8px]">
          <input
            type="number"
            inputMode="decimal"
            min={0}
            max={100}
            step="0.5"
            value={rateText}
            onChange={(event) => setRateText(event.target.value)}
            aria-label={t('Charge percent')}
            className="h-[40px] w-[90px] rounded-[10px] border border-line px-[10px] text-[14px] font-semibold text-ink outline-none focus:border-primary"
          />
          <span className="text-[14px] font-semibold text-ink">%</span>
          <button
            type="button"
            disabled={!isRateChanged || isSaving}
            onClick={() => onSave({ enabled: true, rate })}
            className="ml-auto h-[40px] cursor-pointer rounded-[10px] bg-primary px-[16px] text-[14px] font-semibold text-white transition-colors hover:bg-primary/90 disabled:cursor-not-allowed disabled:bg-primary-disabled"
          >
            {isSaving ? t('Saving...') : t('Save')}
          </button>
        </div>
      )}
      {!isRateValid && <p className="mt-[6px] text-[12px] font-medium text-[#d64545]">{t('Write a number between 0 and 100.')}</p>}
      <p className="mt-[8px] text-[12px] font-medium leading-relaxed text-muted">
        It only applies to orders a partner creates themselves, and the same rule holds for every partner. A change applies to new orders, not running ones.
      </p>
    </div>
  );
}
