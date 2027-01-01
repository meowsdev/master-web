'use client';

import { HugeiconsIcon } from '@hugeicons/react';
import { ArrowLeft01Icon, Cancel01Icon } from '@hugeicons/core-free-icons';
import { HEADER_BAR_HEIGHT_CLASS } from '@/components/modals/side-panel';
import { LoadingState } from '@/components/ui/BrandLoader';
import { usePartnerPageById } from '@/hooks/usePartners';
import { useT } from '@/lib/i18n';
import { PartnerPageView } from './PartnerPageView';

/**
 * A partner's page in the middle of the app, opened from their card in the Partners list or from their row
 * in the Inbox (owner, 2027-01-01) -- the very page `supeer.app/p/<name>` serves, with a header of its own
 * so it can be closed again.
 *
 * It is fetched by account id, which records no visit: reading a partner from the list is not a click on
 * their share link, and their marketing numbers keep their meaning.
 */
export function PartnerPageCanvas({ userId, onClose, onBack }: { userId: string; onClose: () => void; onBack: () => void }) {
  const t = useT();
  const { data: profile, isLoading } = usePartnerPageById(userId);
  const title = profile ? profile.companyName || profile.name || t('Partner') : t('Partner');

  return (
    <>
      <header className={`flex ${HEADER_BAR_HEIGHT_CLASS} shrink-0 items-center gap-[8px] border-b border-line bg-white px-[16px]`}>
        <button type="button" onClick={onBack} aria-label={t('Back')} className="flex size-[36px] shrink-0 cursor-pointer items-center justify-center rounded-full text-ink hover:bg-surface md:hidden">
          <HugeiconsIcon icon={ArrowLeft01Icon} size={20} />
        </button>
        <h2 className="min-w-0 flex-1 truncate text-[16px] font-semibold text-ink">{title}</h2>
        <button type="button" onClick={onClose} aria-label={t('Close')} title={t('Close')} className="flex size-[36px] shrink-0 cursor-pointer items-center justify-center rounded-full text-ink hover:bg-surface">
          <HugeiconsIcon icon={Cancel01Icon} size={20} />
        </button>
      </header>

      {isLoading && (
        <div className="flex flex-1 items-center justify-center bg-surface">
          <LoadingState label={t('Loading partner...')} />
        </div>
      )}
      {!isLoading && !profile && (
        <div className="flex flex-1 items-center justify-center bg-surface px-[24px] text-center">
          <p className="max-w-[320px] text-[13px] leading-relaxed text-muted">{t('This partner could not be loaded.')}</p>
        </div>
      )}
      {profile && <PartnerPageView profile={profile} />}
    </>
  );
}
