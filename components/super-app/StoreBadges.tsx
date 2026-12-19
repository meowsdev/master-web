'use client';

import Image from 'next/image';
import { ReactNode } from 'react';
import { useQuery } from '@tanstack/react-query';
import { COMPANY_PROFILE_QUERY_KEY, companyProfileService } from '@/services/company-profile.service';
import { useT } from '@/lib/i18n';

/*
 * The store badges are exported from Figma as pieces that are stored flipped
 * and pre-scaled (hence the negative Y scale), so they are placed with the
 * exact offsets from the design to stay pixel-identical. Their Figma sizes have decimals: the attributes are rounded
 * and the exact size is set in `style` (Next.js warns when an image's CSS changes only its width or only its height).
 * `eager`: the badges are small and often the largest thing on screen when a panel opens.
 *
 * They stay side by side on a phone, never one above the other (owner, 2026-12-19). Their insides are placed at
 * exact pixel offsets and cannot reflow, so the pair is shrunk instead: `--store-badge-scale` sizes the outer box
 * AND scales the artwork inside it, so the two can never disagree. From `md` up the scale is 1, which is the
 * design untouched — the web keeps exactly what it had.
 */
const BADGE_SCALE = '[--store-badge-scale:0.72] sm:[--store-badge-scale:0.82] md:[--store-badge-scale:1]';
/** The space the badge takes in the layout: the design's 180 × 52, times the scale of this screen. */
const BADGE_BOX = `relative h-[calc(52px*var(--store-badge-scale))] w-[calc(180px*var(--store-badge-scale))] shrink-0 ${BADGE_SCALE}`;
/** The artwork at its exact design size, shrunk from the box's top-left corner so every offset still lines up. */
const BADGE_ART = 'absolute left-0 top-0 h-[52px] w-[180px] origin-top-left [transform:scale(var(--store-badge-scale))]';
/** The store links an admin set in the company profile (Company Profile → edit → App download); guests read it too. */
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
  const t = useT();
  return (
    <StoreLink href={useStoreLink('appStoreUrl')} label={t('Download on the App Store')}>
      <div className={BADGE_BOX}>
        <div className={BADGE_ART}>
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
        <span className="sr-only">{t('Download on the App Store')}</span>
        </div>
      </div>
    </StoreLink>
  );
}

export function GooglePlayBadge() {
  const t = useT();
  return (
    <StoreLink href={useStoreLink('playStoreUrl')} label={t('Get it on Google Play')}>
      <div className={BADGE_BOX}>
        <div className={`${BADGE_ART} flex items-center justify-center`}>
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
      </div>
    </StoreLink>
  );
}
