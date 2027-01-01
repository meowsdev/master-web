'use client';

import { PersonAvatar } from '@/components/super-app/PersonAvatar';
import { usePartnerPageById } from '@/hooks/usePartners';
import { useT } from '@/lib/i18n';

/**
 * "Your partner for this order": who the client picked on their page, shown inside the order form so the one
 * thing that makes this order different from any other is never a surprise (owner, 2027-01-01).
 *
 * Read-only on purpose. Dropping the partner again is leaving the form and ordering the ordinary way, which
 * is one press of the same service in the list.
 */
export function PartnerOrderRow({ partnerUserId }: { partnerUserId: string }) {
  const t = useT();
  const { data: partner } = usePartnerPageById(partnerUserId);
  const name = partner ? partner.companyName || partner.name || t('Partner') : t('Partner');

  return (
    <div className="mt-[14px] flex items-center gap-[12px] rounded-[12px] border border-line bg-white px-[12px] py-[10px]">
      <PersonAvatar name={name} photoUrl={partner?.profilePhoto ?? null} seed={partnerUserId} sizeClass="size-[40px]" textClass="text-[15px]" />
      <div className="min-w-0 flex-1">
        <p className="truncate text-[14px] font-semibold text-ink">{name}</p>
        <p className="text-[12px] text-muted">{t('Your partner for this order')}</p>
      </div>
    </div>
  );
}
