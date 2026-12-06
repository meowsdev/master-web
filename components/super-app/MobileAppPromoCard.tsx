'use client';

import { useQuery } from '@tanstack/react-query';
import { WELCOME_SLIDES_PUBLIC, WELCOME_SLIDES_QUERY_KEY, welcomeBannerService } from '@/services/welcome-banner.service';
import { Skeleton } from '@/components/ui/Skeleton';
import { AppStoreBadge, GooglePlayBadge } from './StoreBadges';
import { WelcomeSlides } from './WelcomeSlides';

/*
 * Left 500×500 welcome card: the banner slides an admin uploads (pictures, videos, audio), the newest five, with the
 * store badges fixed at the bottom. No logo on the banner: the logged-out header shows the full logo.
 * There is no built-in banner any more (owner's rule, 2026-12-06): while the slides load, if none are uploaded or the
 * server cannot be reached, the card is a skeleton (still with the store badges), never an old default picture.
 */
export function MobileAppPromoCard() {
  const { data: slides = [] } = useQuery({ queryKey: WELCOME_SLIDES_QUERY_KEY, queryFn: welcomeBannerService.list, staleTime: 5 * 60_000, retry: 1 });
  const shown = slides.slice(0, WELCOME_SLIDES_PUBLIC);

  return (
    <div className="relative size-[500px] shrink-0 overflow-clip rounded-[12px] border border-line bg-white">
      {shown.length > 0 ? (
        <WelcomeSlides slides={shown} />
      ) : (
        <>
          <Skeleton className="absolute inset-0" />
          <div className="absolute bottom-[16px] left-1/2 z-20 flex -translate-x-1/2 items-center gap-[12px]">
            <GooglePlayBadge />
            <AppStoreBadge />
          </div>
        </>
      )}
    </div>
  );
}
