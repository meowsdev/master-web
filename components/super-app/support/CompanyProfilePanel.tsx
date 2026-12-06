'use client';

import { useQuery } from '@tanstack/react-query';
import { COMPANY_PROFILE_QUERY_KEY, CompanyProfile, companyProfileService } from '@/services/company-profile.service';
import { useOrderPanelStore } from '@/store/useOrderPanelStore';
import { CompanyProfileDrawer } from './CompanyProfileDrawer';

/** Until an admin fills the company profile (or while it loads / cannot load), the drawer shows plain "Support". */
const NO_COMPANY: CompanyProfile = { name: null, tagline: null, bio: null, logoUrl: null, updatedAt: null };

/*
 * The one Company Info drawer of the page (app/page.tsx), open while the right-hand panel is 'companyProfile'.
 * Everything opens this same drawer: the Support chat (on its own, and from its header) and the guest's full logo.
 */
export function CompanyProfilePanel() {
  const isOpen = useOrderPanelStore((state) => state.kind === 'companyProfile');
  const close = useOrderPanelStore((state) => state.close);
  const { data: company } = useQuery({
    queryKey: COMPANY_PROFILE_QUERY_KEY,
    queryFn: companyProfileService.get,
    staleTime: 5 * 60 * 1000,
    retry: 1,
  });
  if (!isOpen) return null;
  return <CompanyProfileDrawer profile={company ?? NO_COMPANY} onClose={close} />;
}
