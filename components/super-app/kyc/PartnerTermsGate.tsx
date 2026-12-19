'use client';

import { useState } from 'react';
import { translate, useT } from '@/lib/i18n';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { partnerTermsService } from '@/services/partner-terms.service';
import { TermsText } from './TermsText';

const apiError = (error: unknown, fallback: string) => {
  const message = (error as { response?: { data?: { message?: string | string[] } } })?.response?.data?.message;
  return (Array.isArray(message) ? message[0] : message) || fallback;
};

/*
 * A verified partner who has not accepted the latest partner terms (the admin published new ones) sees them once,
 * on their next visit, and accepts them to carry on. It cannot be closed without accepting; the acceptance and its
 * version are recorded. Nobody else ever sees this (they accept the terms with their KYC).
 */
export function PartnerTermsGate({ userId }: { userId: string }) {
  const t = useT();
  const queryClient = useQueryClient();
  const queryKey = ['partner-terms-me', userId];
  const { data } = useQuery({ queryKey, queryFn: partnerTermsService.mine, staleTime: 60_000 });
  const [hasAccepted, setHasAccepted] = useState(false);

  const accept = useMutation({
    mutationFn: () => partnerTermsService.accept(terms!.version),
    onSuccess: (result) => {
      queryClient.setQueryData(queryKey, result);
      toast.success(translate('You accepted the new terms. Thank you.'));
    },
    onError: (error) => {
      toast.error(apiError(error, translate('They could not be accepted, please try again.')));
      // Most likely an even newer version: show it.
      setHasAccepted(false);
      void queryClient.invalidateQueries({ queryKey });
    },
  });

  // Nothing to accept while an admin has published no terms (owner, 2026-12-17).
  const terms = data?.terms ?? null;
  if (!data?.needsAcceptance || !terms) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-[16px]">
      <div role="dialog" aria-modal="true" aria-label={terms.title} className="flex max-h-[90vh] w-full max-w-[560px] flex-col rounded-[16px] bg-white text-ink shadow-xl">
        <div className="shrink-0 border-b border-line px-[20px] py-[14px]">
          <p className="text-[13px] font-semibold text-primary">{t('The terms have been updated')}</p>
          <p className="mt-[2px] text-[12px] font-medium text-muted">{t('Read and accept the new terms to carry on working.')}</p>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-[20px] py-[16px]">
          <TermsText terms={terms} />
          <label className="mt-[16px] flex cursor-pointer items-start gap-[10px] rounded-[12px] bg-surface p-[12px]">
            <input type="checkbox" checked={hasAccepted} onChange={(event) => setHasAccepted(event.target.checked)} className="mt-[2px] size-[18px] shrink-0 cursor-pointer accent-primary" />
            <span className="text-[13px] font-semibold leading-relaxed text-ink">{t('I have read, understood and accept all the terms above. The work I do and the way I behave are entirely my own responsibility.')}</span>
          </label>
        </div>
        <div className="shrink-0 border-t border-line px-[20px] py-[14px]">
          <button
            type="button"
            disabled={!hasAccepted || accept.isPending}
            onClick={() => accept.mutate()}
            className="h-[40px] w-full cursor-pointer rounded-[10px] bg-primary text-[14px] font-semibold text-white hover:bg-primary/90 disabled:cursor-not-allowed disabled:bg-primary-disabled"
          >
            {accept.isPending ? t('One moment...') : t('I accept')}
          </button>
        </div>
      </div>
    </div>
  );
}
