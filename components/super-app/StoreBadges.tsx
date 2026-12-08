'use client';

import Image from 'next/image';
import { ReactNode } from 'react';
import { useQuery } from '@tanstack/react-query';
import { COMPANY_PROFILE_QUERY_KEY, companyProfileService } from '@/services/company-profile.service';

/*
 * The store badges are exported from Figma as pieces that are stored flipped
 * and pre-scaled (hence the negative Y scale), so they are placed with the
 * exact offsets from the design to stay pixel-identical. Their Figma sizes have decimals: the attributes are rounded
 * and the exact size is set in `style` (Next.js warns when an image's CSS changes only its width or only its height).
 * `eager`: the badges are small and often the largest thing on screen when a panel opens.
 */
/** The store links an admin set in the company profile (Company Profile → edit → অ্যাপ ডাউনলোড); guests read it too. */
function useStoreLink(store: 'playStoreUrl' | 'appStoreUrl'): string | null {
  const { data } = useQuery({ queryKey: COMPANY_PROFILE_QUERY_KEY, queryFn: companyProfileService.get, staleTime: 5 * 60_000, retry: false });
  return data?.showcase?.app?.[store] ?? null;
}

/** A badge opens its store page in a new tab once a link is set; without one it is just the picture, as before. */
function StoreLink({ href, label, children }: { href: string | null; label: string; children: ReactNode }) {
  if (!href) return <>{children}</>;
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" aria-label={label} className="shrink-0 transition-transform hover:scale-[1.03]">
      {children}
    </a>
  );
}

export function AppStoreBadge() {
  return (
    <StoreLink href={useStoreLink('appStoreUrl')} label="Download on the App Store">
      <div className="relative h-[52px] w-[180px] shrink-0">
        <Image
          loading="eager"
          src="/welcome/appstore-outline.svg"
          alt=""
          width={178}
          height={50}
          style={{ width: 178, height: 50.038 }}
          className="absolute left-px top-[0.98px] max-w-none"
        />
        <div className="absolute inset-0 flex items-center justify-center">
          <Image
            loading="eager"
            src="/welcome/appstore-bg.svg"
            alt=""
            width={144}
            height={42}
            className="max-w-none flex-none"
            style={{ width: 143.656, height: 41.989, transform: 'scale(1.25, -1.24)' }}
          />
        </div>
        <Image
          loading="eager"
          src="/welcome/appstore-apple.svg"
          alt=""
          width={28}
          height={33}
          style={{ width: 27.675, height: 33.165 }}
          className="absolute left-[17.06px] top-[8.08px] max-w-none"
        />
        <Image
          loading="eager"
          src="/welcome/appstore-name.svg"
          alt=""
          width={106}
          height={23}
          style={{ width: 106.328, height: 22.637 }}
          className="absolute left-[56.55px] top-[23.4px] max-w-none"
        />
        <Image
          loading="eager"
          src="/welcome/appstore-caption.svg"
          alt=""
          width={103}
          height={9}
          style={{ width: 103.375, height: 9.079 }}
          className="absolute left-[58.23px] top-[8.52px] max-w-none"
        />
        <span className="sr-only">Download on the App Store</span>
      </div>
    </StoreLink>
  );
}

export function GooglePlayBadge() {
  return (
    <StoreLink href={useStoreLink('playStoreUrl')} label="Get it on Google Play">
      <div className="flex h-[52px] w-[179.753px] shrink-0 items-center justify-center">
        <Image
          loading="eager"
          src="/welcome/googleplay.svg"
          alt="Get it on Google Play"
          width={144}
          height={42}
          className="max-w-none flex-none"
          style={{ width: 143.802, height: 41.6, transform: 'scale(1.25, -1.25)' }}
        />
      </div>
    </StoreLink>
  );
}
