'use client';

import { useState } from 'react';
import { translate, useT } from '@/lib/i18n';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { platformSettingsService } from '@/services/platform-settings.service';

const QUERY_KEY = ['admin-platform-order-commission'];

/*
 * Admin only: the global commission on orders from the platform (the platform's share). Every partner without
 * their own rate gets it, which is every partner added from now on; a partner's own rate (set on their details)
 * wins over it. New orders only: running orders keep their percent.
 */
export function PlatformCommissionCard() {
  const t = useT();
  const queryClient = useQueryClient();
  const { data, isLoading, isError } = useQuery({ queryKey: QUERY_KEY, queryFn: platformSettingsService.getPlatformOrderCommission });
  const save = useMutation({
    mutationFn: platformSettingsService.setPlatformOrderCommission,
    onSuccess: (saved) => {
      queryClient.setQueryData(QUERY_KEY, saved);
      toast.success(`${translate('The global commission on platform orders is now')} ${saved.rate}%`);
    },
    onError: () => toast.error(translate('It could not be saved, try again.')),
  });

  if (isLoading) return null;
  if (isError || !data) return <p className="mt-[8px] text-[12px] font-medium text-[#d64545]">{t('The global commission could not be loaded.')}</p>;
  return <RateForm key={data.rate} saved={data.rate} isSaving={save.isPending} onSave={(rate) => save.mutate(rate)} />;
}

function RateForm({ saved, isSaving, onSave }: { saved: number; isSaving: boolean; onSave: (rate: number) => void }) {
  const t = useT();
  const [text, setText] = useState(String(saved));
  const rate = Number(text);
  const isValid = text.trim() !== '' && Number.isFinite(rate) && rate >= 0 && rate <= 100;

  return (
    <div className="rounded-[12px] border border-line bg-white p-[14px]">
      <span className="flex flex-col">
        <span className="text-[14px] font-semibold text-ink">{t('Commission on platform orders')}</span>
        <span className="text-[12px] font-medium text-muted">{t('Now')} {saved}% · {t('the platform&apos;s share of every order that comes from the platform')}</span>
      </span>
      <div className="mt-[12px] flex items-center gap-[8px]">
        <input
          type="number"
          inputMode="decimal"
          min={0}
          max={100}
          step="0.5"
          value={text}
          onChange={(event) => setText(event.target.value)}
          aria-label={t('Global commission on platform orders')}
          className="h-[40px] w-[90px] rounded-[10px] border border-line px-[10px] text-[14px] font-semibold text-ink outline-none focus:border-primary"
        />
        <span className="text-[14px] font-semibold text-ink">%</span>
        <button
          type="button"
          disabled={!isValid || rate === saved || isSaving}
          onClick={() => onSave(rate)}
          className="ml-auto h-[40px] cursor-pointer rounded-[10px] bg-primary px-[16px] text-[14px] font-semibold text-white transition-colors hover:bg-primary/90 disabled:cursor-not-allowed disabled:bg-primary-disabled"
        >
          {isSaving ? t('Saving...') : t('Save')}
        </button>
      </div>
      {!isValid && <p className="mt-[6px] text-[12px] font-medium text-[#d64545]">{t('Write a number between 0 and 100.')}</p>}
      <p className="mt-[8px] text-[12px] font-medium leading-relaxed text-muted">
        Any partner without a rate of their own (every new partner) gets this one. To give someone a different rate, go to the Commission section of their profile. A change applies to new orders, not running ones.
      </p>
    </div>
  );
}
