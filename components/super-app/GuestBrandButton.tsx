'use client';

import { useState } from 'react';
import Image from 'next/image';
import { useQuery } from '@tanstack/react-query';
import { COMPANY_PROFILE_QUERY_KEY, CompanyProfile, companyProfileService } from '@/services/company-profile.service';
import { CompanyProfileDrawer } from './support/CompanyProfileDrawer';

const NO_COMPANY: CompanyProfile = { name: null, tagline: null, bio: null, logoUrl: null, updatedAt: null };

/*
 * The logged-out header's brand: the full logo (mark + "SupeerApp", public/brand/full-logo.svg) where a signed-in
 * person sees their own photo and name. A click opens the company's info (Company Info) in the right-hand panel.
 */
export function GuestBrandButton() {
  const [isOpen, setIsOpen] = useState(false);
  const { data: company } = useQuery({ queryKey: COMPANY_PROFILE_QUERY_KEY, queryFn: companyProfileService.get, staleTime: 5 * 60_000, retry: 1 });

  return (
    <>
      <button type="button" onClick={() => setIsOpen((value) => !value)} title="Company Info" aria-label="SupeerApp: company info" className="shrink-0 cursor-pointer transition-opacity hover:opacity-85">
        <Image src="/brand/full-logo.svg" alt="SupeerApp" width={120} height={24} priority />
      </button>
      {isOpen && <CompanyProfileDrawer profile={company ?? NO_COMPANY} onClose={() => setIsOpen(false)} />}
    </>
  );
}
