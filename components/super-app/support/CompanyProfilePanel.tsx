'use client';

import { useQuery } from '@tanstack/react-query';
import { AuthDrawerShell } from '@/components/modals/auth/AuthDrawerShell';
import { Skeleton } from '@/components/ui/Skeleton';
import { COMPANY_PROFILE_QUERY_KEY, companyProfileService } from '@/services/company-profile.service';
import { useOrderPanelStore } from '@/store/useOrderPanelStore';
import { CompanyProfileDrawer } from './CompanyProfileDrawer';
import { useT } from '@/lib/i18n';

/*
 * The one Company Info drawer of the page (app/page.tsx), open while the right-hand panel is 'companyProfile'.
 * Everything opens this same drawer: the Support chat (on its own, and from its header) and the rail's logo icon,
 * which every role has (owner, 2026-12-10).
 * Until the company profile has come from the server (or if it cannot), the drawer shows a skeleton, no defaults.
 */
export function CompanyProfilePanel() {
  const t = useT();
  const isOpen = useOrderPanelStore((state) => state.kind === 'companyProfile');
  const close = useOrderPanelStore((state) => state.close);
  const { data: company } = useQuery({
    queryKey: COMPANY_PROFILE_QUERY_KEY,
    queryFn: companyProfileService.get,
    staleTime: 5 * 60 * 1000,
    retry: 1,
  });
  if (!isOpen) return null;
  if (!company) {
    return (
      <AuthDrawerShell title={t('Company Info')} onClose={close} avatar={<Skeleton className="size-[120px] rounded-full" />}>
        <div className="flex flex-col items-center gap-[10px]">
          <Skeleton className="h-[18px] w-[160px] rounded-[4px]" />
          <Skeleton className="h-[12px] w-[220px] rounded-[4px]" />
        </div>
        <div className="mt-[24px] grid grid-cols-2 gap-[8px]">
          {Array.from({ length: 4 }, (_, index) => (
            <Skeleton key={index} className="h-[76px] rounded-[12px]" />
          ))}
        </div>
        <Skeleton className="mt-[24px] h-[160px] rounded-[12px]" />
      </AuthDrawerShell>
    );
  }
  return <CompanyProfileDrawer profile={company} onClose={close} />;
}
