'use client';

import { useState } from 'react';
import { translate, useT } from '@/lib/i18n';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { platformSettingsService } from '@/services/platform-settings.service';
import { formatTaka } from '@/components/modals/place-order/format-taka';

const QUERY_KEY = ['admin-partner-due-limit'];

/*
 * Admin only: how much a partner may owe the platform and still accept work (owner, 2026-12-13). A due below
 * this changes nothing; a due that reaches it stops them accepting, though the offer and its notification
 * still arrive. Every partner without a limit of their own follows this one, and a company employee is never
 * stopped by a due at all.
 */
export function PartnerDueLimitCard() {
  const t = useT();
  const queryClient = useQueryClient();
  const { data, isLoading, isError } = useQuery({ queryKey: QUERY_KEY, queryFn: platformSettingsService.getPartnerDueLimit });
  const save = useMutation({
    mutationFn: platformSettingsService.setPartnerDueLimit,
    onSuccess: (saved) => {
      queryClient.setQueryData(QUERY_KEY, saved);
      toast.success(`${translate('Partners may now owe up to')} ${formatTaka(saved.limit)} ${translate('and still take work')}`);
    },
    onError: () => toast.error(translate('It could not be saved, try again.')),
  });

  if (isLoading) return null;
  if (isError || !data) return <p className="mt-[8px] text-[12px] font-medium text-[#d64545]">{t('The due limit could not be loaded.')}</p>;
  return <LimitForm key={data.limit} saved={data.limit} isSaving={save.isPending} onSave={(limit) => save.mutate(limit)} />;
}

function LimitForm({ saved, isSaving, onSave }: { saved: number; isSaving: boolean; onSave: (limit: number) => void }) {
  const t = useT();
  const [text, setText] = useState(String(saved));
  const limit = Number(text);
  const isValid = text.trim() !== '' && Number.isInteger(limit) && limit >= 0;

  return (
    <div className="rounded-[12px] border border-line bg-white p-[14px]">
      <span className="flex flex-col">
        <span className="text-[14px] font-semibold text-ink">{t('How much a partner may owe')}</span>
        <span className="text-[12px] font-medium text-muted">Now {formatTaka(saved)} · owing less than this, they can still take work</span>
      </span>
      <div className="mt-[12px] flex items-center gap-[8px]">
        <span className="text-[14px] font-semibold text-ink">৳</span>
        <input
          type="number"
          inputMode="numeric"
          min={0}
          step="100"
          value={text}
          onChange={(event) => setText(event.target.value)}
          aria-label={t('How much a partner may owe and still accept work')}
          className="h-[40px] w-[110px] rounded-[10px] border border-line px-[10px] text-[14px] font-semibold text-ink outline-none focus:border-primary"
        />
        <button
          type="button"
          disabled={!isValid || limit === saved || isSaving}
          onClick={() => onSave(limit)}
          className="ml-auto h-[40px] cursor-pointer rounded-[10px] bg-primary px-[16px] text-[14px] font-semibold text-white transition-colors hover:bg-primary/90 disabled:cursor-not-allowed disabled:bg-primary-disabled"
        >
          {isSaving ? t('Saving...') : t('Save')}
        </button>
      </div>
      {!isValid && <p className="mt-[6px] text-[12px] font-medium text-[#d64545]">{t('Write a whole number, 0 or more.')}</p>}
      <p className="mt-[8px] text-[12px] font-medium leading-relaxed text-muted">
        A partner owing {formatTaka(Math.max(0, saved - 1))} can still accept an order; at {formatTaka(saved)} they cannot, though the order and its notification still reach them. To give someone their own limit, go to the Due limit section of their profile. A company employee is never stopped by a due.
      </p>
    </div>
  );
}
