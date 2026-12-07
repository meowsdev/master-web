'use client';

import { useQuery } from '@tanstack/react-query';
import { Skeleton } from '@/components/ui/Skeleton';
import { COMPANY_PROFILE_QUERY_KEY, companyProfileService } from '@/services/company-profile.service';

/*
 * The Login panel's top circle: the logo the admin uploads on the Company Profile, the same one Support shows
 * (owner, 2026-12-07). A skeleton while it loads and when no logo was uploaded.
 */
export function CompanyLogoAvatar() {
  const { data: company, isPending } = useQuery({
    queryKey: COMPANY_PROFILE_QUERY_KEY,
    queryFn: companyProfileService.get,
    staleTime: 5 * 60 * 1000,
    retry: 1,
  });

  // While loading, and when no logo was uploaded: a skeleton, never a built-in picture (owner's rule).
  if (isPending || !company?.logoUrl) return <Skeleton className="size-[120px] shrink-0 rounded-full" />;
  return (
      // eslint-disable-next-line @next/next/no-img-element -- an uploaded file on any host, as in the Support row
      <img src={company.logoUrl} alt={company.name || 'Logo'} className="size-[120px] shrink-0 rounded-full border border-line bg-white object-cover" />
  );
}
