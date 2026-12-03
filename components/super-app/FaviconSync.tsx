'use client';

import { useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { companyFaviconHref } from '@/lib/company-favicon';
import { COMPANY_PROFILE_QUERY_KEY, companyProfileService } from '@/services/company-profile.service';

/*
 * Keeps the tab's favicon on the company logo while the page is open. The server already renders it
 * (`generateMetadata` in app/layout.tsx); this catches a new logo saved by the admin, which updates the shared
 * company-profile query, without a reload. No logo: the built-in icons stay.
 */
export function FaviconSync() {
  const { data } = useQuery({
    queryKey: COMPANY_PROFILE_QUERY_KEY,
    queryFn: companyProfileService.get,
    staleTime: 5 * 60 * 1000,
  });
  const href = companyFaviconHref(data);

  useEffect(() => {
    if (!href) return;
    document.querySelectorAll<HTMLLinkElement>('link[rel~="icon"], link[rel="apple-touch-icon"]').forEach((link) => {
      if (link.getAttribute('href') === href) return;
      // The fallback links carry a type (image/svg+xml); the logo may be any format, so let the browser sniff it.
      link.removeAttribute('type');
      link.href = href;
    });
  }, [href]);

  return null;
}
