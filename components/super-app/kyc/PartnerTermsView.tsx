'use client';

import { PartnerTerms } from '@/services/partner-terms.service';
import { TermsText } from './TermsText';
import { useT } from '@/lib/i18n';

/* The partner terms: text only, then the acceptance box and Submit & Confirm at the end of it. */
export function PartnerTermsView({
  terms,
  isLoadingTerms,
  hasAccepted,
  onAcceptedChange,
  isSending,
  onBack,
  onConfirm,
  intro = 'Read the terms below carefully before you submit.',
  acceptLabel = 'I accept these terms. My work and conduct are my own responsibility.',
  confirmLabel = 'Submit & Confirm',
}: {
  terms: PartnerTerms | null;
  isLoadingTerms: boolean;
  hasAccepted: boolean;
  onAcceptedChange: (value: boolean) => void;
  isSending: boolean;
  onBack: () => void;
  onConfirm: () => void;
  /** The office fills this form in for a partner: the same page, its wording addressed to them. */
  intro?: string;
  acceptLabel?: string;
  confirmLabel?: string;
}) {
  const t = useT();
  return (
    <div className="mt-[16px]">
      <p className="mb-[10px] text-[12px] font-medium text-muted">{t(intro)}</p>
      {isLoadingTerms && <p className="text-[14px] font-medium text-muted">{t('Loading the terms...')}</p>}
      {/* The terms are the office's own text and come only from the database: before they are published there is
          nothing to accept, and nothing can be sent (owner, 2026-12-17). */}
      {!isLoadingTerms && !terms && (
        <p className="text-[14px] font-medium text-[#d64545]">{t('The office has not published the partner terms yet. You can submit once they do.')}</p>
      )}
      {terms && <TermsText terms={terms} />}

      {/* Nothing published means nothing to accept: the box and the submit button would only look broken. */}
      {terms && (
        <label className="mt-[16px] flex cursor-pointer items-start gap-[10px] rounded-[12px] bg-surface p-[12px]">
          <input type="checkbox" checked={hasAccepted} onChange={(event) => onAcceptedChange(event.target.checked)} className="mt-[2px] size-[18px] shrink-0 cursor-pointer accent-primary" />
          <span className="text-[13px] font-semibold leading-relaxed text-ink">{t(acceptLabel)}</span>
        </label>
      )}

      <div className="mt-[20px] flex items-center gap-[10px]">
        <button type="button" disabled={isSending} onClick={onBack} className="h-[40px] flex-1 cursor-pointer rounded-[10px] border border-chip bg-white text-[14px] font-semibold text-ink hover:bg-surface disabled:opacity-50">
          {t('Back')}
        </button>
        {terms && (
          <button
            type="button"
            disabled={!hasAccepted || isSending}
            onClick={onConfirm}
            className="h-[40px] flex-1 cursor-pointer rounded-[10px] bg-primary text-[14px] font-semibold text-white hover:bg-primary/90 disabled:cursor-not-allowed disabled:bg-primary-disabled"
          >
            {isSending ? t('Submitting...') : t(confirmLabel)}
          </button>
        )}
      </div>
      {terms && !hasAccepted && <p className="mt-[10px] text-center text-[12px] font-medium text-muted">{t('Tick the box accepting the terms before you submit.')}</p>}
    </div>
  );
}
