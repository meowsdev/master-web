'use client';

import Image from 'next/image';
import { useQuery } from '@tanstack/react-query';
import { Skeleton } from '@/components/ui/Skeleton';
import { COMPANY_PROFILE_QUERY_KEY, companyProfileService } from '@/services/company-profile.service';

/*
 * The Login panel's top circle: the logo the admin uploads on the Company Profile, the same one Support shows
 * (owner, 2026-12-07). A skeleton while it loads; the grey camera circle only when no logo was uploaded.
 */
export function CompanyLogoAvatar() {
  const { data: company, isPending } = useQuery({
    queryKey: COMPANY_PROFILE_QUERY_KEY,
    queryFn: companyProfileService.get,
    staleTime: 5 * 60 * 1000,
    retry: 1,
  });

  if (isPending) return <Skeleton className="size-[120px] shrink-0 rounded-full" />;
  if (company?.logoUrl) {
    return (
      // eslint-disable-next-line @next/next/no-img-element -- an uploaded file on any host, as in the Support row
      <img src={company.logoUrl} alt={company.name || 'Logo'} className="size-[120px] shrink-0 rounded-full border border-line bg-white object-cover" />
    );
  }
  return <Image src="/auth/avatar-placeholder.svg" alt="" width={120} height={120} className="shrink-0" />;
}
