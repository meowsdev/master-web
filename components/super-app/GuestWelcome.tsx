'use client';

import { HEADER_BAR_HEIGHT_CLASS } from '@/components/modals/side-panel';
import { useRef } from 'react';
import { HugeiconsIcon } from '@hugeicons/react';
import { ArrowLeft01Icon } from '@hugeicons/core-free-icons';
import { useFitScale } from '@/hooks/useFitScale';
import { MobileAppPromoCard } from './MobileAppPromoCard';
import { QrLoginCard } from './QrLoginCard';
import { LandingPage, LandingProgress, NextPageButton, useLandingPages } from './GuestLanding';
import { useT } from '@/lib/i18n';

interface GuestWelcomeProps {
  /** Logged out: the header's one Join Now. A signed-in person is already in, so they get the header without it. */
  onOpenAuth?: (mode?: 'LOGIN' | 'REGISTER') => void;
  /** Phones: returns from the landing canvas to the list (shown only below md). */
  onBack?: () => void;
}

/**
 * The QR login card is hidden for now (QR login is not in use); set this to true to bring it back next to the banner.
 * The card and its code stay in QrLoginCard.tsx.
 */
const SHOW_QR_LOGIN = false;

// Figma card geometry: two 500px cards with a 48px gap, or one 500px card when stacked (or when the QR card is off).
const CARD_SIZE = 500;
const CARD_GAP = 48;
const ROW_WIDTH = SHOW_QR_LOGIN ? CARD_SIZE * 2 + CARD_GAP : CARD_SIZE;
// Side by side only at full Figma size; anywhere narrower the cards stack (and only
// shrink once a single 500px card no longer fits), so text is never scaled down needlessly.
const MIN_ROW_SCALE = 1;

/*
 * The welcome landing canvas, built from the Figma welcome frame: the banner slider and the company's pages under it.
 * A visitor sees it whenever nothing is open; a signed-in person sees the same thing when they click the logo
 * (useHomeViewStore, owner 2026-12-10), without the Join Now button.
 * Colors (#38C792, #697586, #F7F5F3, #F7F5F3) are that design's own tokens and
 * intentionally differ from the WhatsApp chat palette; the typeface comes from
 * the --font-brand stack (app/globals.css).
 */
export function GuestWelcome({ onOpenAuth, onBack }: GuestWelcomeProps) {
  const t = useT();
  const contentAreaRef = useRef<HTMLDivElement>(null);
  // Under the banner: every part of the company's info as its own page, each sliding up over the one before.
  const scrollRef = useRef<HTMLDivElement>(null);
  const pages = useLandingPages();
  const showNextPage = () => {
    const area = scrollRef.current;
    if (area) area.scrollTo({ top: area.clientHeight, behavior: 'smooth' });
  };
  const { scale, isRow, isMeasured } = useFitScale(contentAreaRef, {
    rowWidth: ROW_WIDTH,
    columnWidth: CARD_SIZE,
    minRowScale: MIN_ROW_SCALE,
  });

  return (
    <div
      className="flex min-w-0 flex-1 flex-col overflow-hidden"
      style={{ fontFamily: 'var(--font-brand)' }}
    >
      <header className={`flex ${HEADER_BAR_HEIGHT_CLASS} shrink-0 items-center ${onBack ? 'justify-between md:justify-end' : 'justify-end'} gap-[10px] border-b border-line bg-white px-[16px] lg:px-[48px]`}>
        {onBack && (
          <button type="button" onClick={onBack} aria-label={t('Back')} className="flex size-[36px] shrink-0 cursor-pointer items-center justify-center rounded-full text-ink hover:bg-surface md:hidden">
            <HugeiconsIcon icon={ArrowLeft01Icon} size={20} />
          </button>
        )}
        {/* The one Join Now of the guest screen (it used to sit in the chat list's header): opens the phone + OTP login. */}
        {onOpenAuth && (
          <button
            type="button"
            onClick={() => onOpenAuth('LOGIN')}
            className="btn-warm relative flex h-[40px] shrink-0 overflow-hidden cursor-pointer items-center justify-center whitespace-nowrap rounded-[10px] px-[20px] text-[14px] font-semibold text-white transition-transform hover:scale-105" style={{ filter: 'none' }}
          >
            {/* A soft light sweeps left to right across it, like the Tap to Schedule bar. */}
            <span aria-hidden className="schedule-cta-shine pointer-events-none absolute inset-y-0 left-0 w-[30%] bg-gradient-to-r from-transparent via-white/35 to-transparent" />
            <span className="relative">{t('Join Now')}</span>
          </button>
        )}
      </header>

      <div className="relative flex min-h-0 flex-1 flex-col">
      <div ref={scrollRef} className="min-h-0 flex-1 overflow-y-auto overscroll-contain bg-surface">
      <LandingPage scrollRef={scrollRef} index={0} isFirst>
      {/* Measured box: its width minus padding is what the cards may use. */}
      <div ref={contentAreaRef} className="flex flex-1 flex-col bg-surface p-[24px] sm:p-[48px]">
        {/*
          `zoom` shrinks the fixed-pixel Figma cards while keeping layout size in sync
          (unlike transform). `m-auto` centers the content yet keeps it reachable
          when it is taller than the viewport.
        */}
        <div
          className={`m-auto flex items-center justify-center transition-opacity duration-150 ${
            isRow ? 'flex-row' : 'flex-col'
          } ${isMeasured ? 'opacity-100' : 'opacity-0'}`}
          style={{ gap: CARD_GAP, zoom: scale }}
        >
          <MobileAppPromoCard />
          {SHOW_QR_LOGIN && onOpenAuth && <QrLoginCard onOtpLogin={() => onOpenAuth('LOGIN')} />}
        </div>
        {/* The arrow that says there is more below (only when there is). */}
        {pages.length > 0 && <NextPageButton onClick={showNextPage} />}
      </div>
      </LandingPage>
      {pages.map((page, index) => (
        // The brand page (logo, name, tagline) alone stays plain white (owner, 2026-12-19).
        <LandingPage key={page.id} scrollRef={scrollRef} index={index + 1} isPlain={page.id === 'brand'}>
          {page.node}
        </LandingPage>
      ))}
      </div>
      {/* Which page of how many (the banner counts as the first). */}
      <LandingProgress scrollRef={scrollRef} count={pages.length + 1} />
      </div>
    </div>
  );
}
