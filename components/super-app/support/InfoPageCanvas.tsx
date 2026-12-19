'use client';

import { HugeiconsIcon } from '@hugeicons/react';
import { ArrowLeft01Icon, Cancel01Icon } from '@hugeicons/core-free-icons';
import { HEADER_BAR_HEIGHT_CLASS } from '@/components/modals/side-panel';
import { CompanyPageKey } from '@/store/useInfoPageStore';
import { CompanyPageContent, companyPageTitle } from './CompanyPolicies';
import { useT } from '@/lib/i18n';

/*
 * An information page (Terms, Privacy Policy...) in the middle chat area, opened from a tab in Company Info (owner,
 * 2026-12-08). Its own header with the title and ✕; on phones, ← goes back to the list. Closing brings the chat back.
 */
export function InfoPageCanvas({ pageKey, onClose, onBack }: { pageKey: CompanyPageKey; onClose: () => void; onBack: () => void }) {
  const t = useT();
  return (
    <>
      <header className={`flex ${HEADER_BAR_HEIGHT_CLASS} shrink-0 items-center gap-[8px] border-b border-line bg-white px-[16px]`}>
        <button type="button" onClick={onBack} aria-label={t('Back')} className="flex size-[36px] shrink-0 cursor-pointer items-center justify-center rounded-full text-ink hover:bg-surface md:hidden">
          <HugeiconsIcon icon={ArrowLeft01Icon} size={20} />
        </button>
        <h2 className="min-w-0 flex-1 truncate text-[16px] font-semibold text-ink">{companyPageTitle(pageKey)}</h2>
        <button type="button" onClick={onClose} aria-label={t('Close')} title={t('Close')} className="flex size-[36px] shrink-0 cursor-pointer items-center justify-center rounded-full text-ink hover:bg-surface">
          <HugeiconsIcon icon={Cancel01Icon} size={20} />
        </button>
      </header>
      <div className="min-h-0 flex-1 overflow-y-auto bg-surface p-[16px] sm:p-[24px]" style={{ fontFamily: 'var(--font-brand)' }}>
        <div className="mx-auto w-full max-w-[760px]">
          <CompanyPageContent pageKey={pageKey} />
        </div>
      </div>
    </>
  );
}
