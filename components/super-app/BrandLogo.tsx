'use client';

import Image from 'next/image';
import { useQuery } from '@tanstack/react-query';
import { COMPANY_PROFILE_QUERY_KEY, companyProfileService } from '@/services/company-profile.service';

/*
 * The app's logo (rail and sidebar). It is the company logo an admin uploads on the Company Profile, shown whole;
 * until one is set, or while it loads or cannot load, the built-in brand logo.
 */
export function BrandLogo({ size = 36, alt = 'Super App', priority = false }: { size?: number; alt?: string; priority?: boolean }) {
  const { data: company } = useQuery({
    queryKey: COMPANY_PROFILE_QUERY_KEY,
    queryFn: companyProfileService.get,
    staleTime: 5 * 60 * 1000,
    retry: 1,
  });

  if (company?.logoUrl) {
    // eslint-disable-next-line @next/next/no-img-element -- logo URLs come from arbitrary upload hosts
    return <img src={company.logoUrl} alt={alt} width={size} height={size} style={{ width: size, height: size }} className="shrink-0 object-contain" />;
  }
  return <Image src="/chat-list/brand-logo.svg" alt={alt} width={size} height={size} priority={priority} />;
}
