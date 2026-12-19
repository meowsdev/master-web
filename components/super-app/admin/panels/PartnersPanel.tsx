'use client';

import { useQuery } from '@tanstack/react-query';
import { SidePanelShell } from '@/components/modals/SidePanelShell';
import { formatTaka } from '@/components/modals/place-order/format-taka';
import { adminService } from '@/services/admin.service';
import type { PartnerLevel } from '@/types/partner-earnings.types';
import { LEVEL_LABEL } from '../../partner/earnings/earnings-format';
import { useT } from '@/lib/i18n';

/* Partners: a read-only look at each partner's standing, so the admin sees who owes money or is blocked. */
export function PartnersPanel({ onClose }: { onClose: () => void }) {
  const t = useT();
  const { data: partners = [], isLoading } = useQuery({ queryKey: ['admin-partners'], queryFn: adminService.listPartners });

  return (
    <SidePanelShell title={t('Partners')} onClose={onClose}>
      {isLoading && <p className="text-[14px] font-medium text-muted">{t('Loading partners...')}</p>}
      <ul>
        {partners.map((partner) => {
          const rating = Number(partner.rating);
          return (
            <li key={partner.id} className="border-b border-line py-[12px]">
              <div className="flex items-center justify-between gap-[8px]">
                <p className="truncate text-[14px] font-semibold text-ink">
                  {partner.companyName || partner.user.name || partner.user.username}
                  {partner.user.username && <span className="font-medium text-muted"> @{partner.user.username}</span>}
                </p>
                <span className="shrink-0 text-[12px] font-semibold text-muted">{t(LEVEL_LABEL[partner.level as PartnerLevel] ?? partner.level)}</span>
              </div>
              <p className="mt-[2px] text-[12px] font-medium text-muted">{partner.user.mobileNumber}</p>
              <p className="mt-[6px] flex flex-wrap gap-x-[14px] gap-y-[2px] text-[13px] font-medium text-ink">
                <span>★ {rating > 0 ? rating.toFixed(1) : t('New')}</span>
                <span>{partner._count.orders} {t('orders')}</span>
                <span>{partner.totalCompletedOrders} {t('completed')}</span>
                <span>KYC: {t(partner.kyc?.status ?? 'none')}</span>
                {partner.dueAmount > 0 && <span className="font-semibold text-[#d64545]">Owes {formatTaka(partner.dueAmount)}</span>}
                {partner.isBlockedForNegative && <span className="font-semibold text-[#d64545]">{t('Blocked')}</span>}
              </p>
            </li>
          );
        })}
      </ul>
    </SidePanelShell>
  );
}
