'use client';

import { Component, ReactNode, RefObject, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useT } from '@/lib/i18n';
import Image from 'next/image';
import { useQuery } from '@tanstack/react-query';
import { HugeiconsIcon } from '@hugeicons/react';
import { ArrowDown01Icon } from '@hugeicons/core-free-icons';
import { Skeleton } from '@/components/ui/Skeleton';
import { ProfilePhoto } from '@/components/modals/profile/ProfileView';
import { SitePageView } from '@/components/super-app/admin/site-pages/SitePageView';
import { CompanyShowcase, showcaseOf } from '@/lib/company-showcase';
import { FOOTER_PAGES, SITE_PAGE_PATH } from '@/lib/site-page-links';
import { copyrightLine } from '@/lib/copyright';
import { PaymentBanner } from '@/components/site/PaymentBanner';
import { AppStoreBadge, GooglePlayBadge } from './StoreBadges';
import { COMPANY_PROFILE_QUERY_KEY, companyProfileService } from '@/services/company-profile.service';
import { CompanyContactCard, CompanyQuickContact, useSitePage } from './support/CompanyPolicies';
import { CompanyReviewCard, ReviewStars, useCompanyReviews } from './support/CompanyInfoView';
import { PAGER_DOT_ACTIVE, PAGER_DOT_ACTIVE_STYLE, PAGER_DOT_IDLE_HOVER } from './pager-dot';
import { SectionHeading, ShowcaseApp, ShowcaseHotline, ShowcaseHowItWorks, ShowcaseStats, ShowcaseStories, ShowcaseWhyUs } from './support/CompanyShowcaseView';
import { CompanySocialLinks } from './support/CompanySocialLinks';

/*
 * The logged-out landing's story under the login banner (owner, 2026-12-08): a round arrow under the banner says there
 * is more below; each scroll brings the next page up from the bottom, sliding over the one before, in the middle (chat)
 * area. Every part of the company's info gets its own page, in the order people decide to trust a service: who we are
 * (logo, social, name, tagline, call / WhatsApp, and our numbers on the same page) → about us → why choose us → how it works → client stories → app
 * reviews → contact + get the app + call us (one last page). A part an admin has not filled is left out.
 */

const hasText = (page: { intro: string; sections: { heading: string; body: string }[] } | null | undefined) =>
  Boolean(page && (page.intro.trim() || page.sections.some((section) => section.heading.trim() || section.body.trim())));

export interface LandingPageItem {
  id: string;
  node: ReactNode;
}

/** The landing's pages after the banner, each only once its data is there (shares the Support drawer's cache). */
export function useLandingPages(): LandingPageItem[] {
  const { data: company } = useQuery({ queryKey: COMPANY_PROFILE_QUERY_KEY, queryFn: companyProfileService.get, staleTime: 5 * 60_000, retry: 1 });
  const about = useSitePage('ABOUT');
  const contact = useSitePage('CONTACT');
  const { data: reviews = [] } = useCompanyReviews();
  if (!company) return [];
  const showcase = showcaseOf(company.showcase);
  const contactInfo = contact.data?.contact;
  const hasContact = Boolean(contactInfo && [contactInfo.address, contactInfo.phone, contactInfo.email, contactInfo.hours].some((value) => value.trim()));

  // Who we are, only once an admin has put something there: an empty company profile would leave a bare circle and
  // nothing else (owner, 2026-12-17). The same rule the pages below it already follow.
  const hasBrand = Boolean(
    company.logoUrl ||
      company.name?.trim() ||
      company.tagline?.trim() ||
      showcase.hotline.phone ||
      showcase.stats.length > 0 ||
      Object.values(showcase.social).some((link) => link?.trim()),
  );

  const pages: (LandingPageItem | false)[] = [
    hasBrand && {
      id: 'brand',
      node: (
        <PageBody isCentered>
          {/*
           * Who we are, read top to bottom (owner, 2026-12-18): the logo with the name and tagline as one lockup,
           * then the one thing to do (call / WhatsApp), then the numbers that back it up, and the social icons last,
           * in one line (owner, 2026-12-08; the drawer keeps its column). Each part is its own group: 32px between
           * them, 8–16px inside.
           */}
          <div className="flex w-full flex-col items-center gap-[32px]">
            <div className="flex flex-col items-center gap-[18px]">
              <ProfilePhoto photoUrl={company.logoUrl} isLogo />
              <div className="flex flex-col items-center gap-[6px] text-center">
                {company.name && <h2 className="text-[30px] font-bold leading-[1.2] tracking-[-0.8px] text-ink">{company.name}</h2>}
                {company.tagline && <p className="max-w-[460px] text-[15px] font-medium leading-[1.55] text-muted">{company.tagline}</p>}
              </div>
            </div>
            {/* The pair of buttons keeps a readable width instead of stretching the whole page. */}
            <div className="w-full max-w-[400px]">
              <CompanyQuickContact hotline={showcase.hotline.phone} whatsapp={showcase.social.whatsapp} />
            </div>
            {/* Our numbers on the same page as who we are (owner, 2026-12-08), not a page of their own. */}
            {showcase.stats.length > 0 && (
              <div className="w-full max-w-[560px]">
                <ShowcaseStats stats={showcase.stats} />
              </div>
            )}
            <CompanySocialLinks social={showcase.social} layout="row" />
          </div>
        </PageBody>
      ),
    },
    hasText(about.data) && {
      id: 'about',
      node: (
        <PageBody eyebrow="About us">
          {about.data && <SitePageView page={{ ...about.data, contact: null }} />}
        </PageBody>
      ),
    },
    (showcase.whyUs.items.length > 0 || Boolean(showcase.whyUs.imageUrl)) && { id: 'why-us', node: <PageBody><ShowcaseWhyUs whyUs={showcase.whyUs} /></PageBody> },
    (showcase.howItWorks.steps.length > 0 || Boolean(showcase.howItWorks.videoUrl)) && {
      id: 'how-it-works',
      node: <PageBody><ShowcaseHowItWorks howItWorks={showcase.howItWorks} /></PageBody>,
    },
    showcase.stories.items.length > 0 && { id: 'stories', node: <PageBody><ShowcaseStories stories={showcase.stories} /></PageBody> },
    reviews.length > 0 && { id: 'reviews', node: <LandingReviews /> },
    // The last page (owner, 2026-12-08): how to reach us, get the app and call us, together. The contact card brings
    // its own "Contact" label.
    (hasContact || Boolean(showcase.app.playStoreUrl || showcase.app.appStoreUrl) || Boolean(showcase.hotline.phone)) && {
      id: 'contact-app',
      node: (
        <PageBody>
          {hasContact && <CompanyContactCard />}
          <ShowcaseApp app={showcase.app} />
          <ShowcaseHotline hotline={showcase.hotline} whatsapp={showcase.social.whatsapp} />
        </PageBody>
      ),
    },
    // The very last page: the website's footer (owner, 2026-12-08), always there.
    { id: 'footer', node: <LandingFooter companyName={company.name ?? ''} app={showcase.app} /> },
  ];
  return pages.filter((page): page is LandingPageItem => page !== false);
}

/*
 * A page that stays put once it reaches the top while the next one slides over it. A page taller than the area first
 * scrolls to its own end, then stays (its `top` is how much it is taller, negative), so nothing of it is ever hidden.
 */
function useStackTop(sectionRef: RefObject<HTMLElement | null>, scrollRef: RefObject<HTMLElement | null>, peek: number) {
  const [top, setTop] = useState(0);
  useLayoutEffect(() => {
    const section = sectionRef.current;
    const area = scrollRef.current;
    if (!section || !area) return;
    // A page stops `peek` px below the top (the earlier pages' edges show above it), or, when taller, at its own end.
    const measure = () => setTop(Math.min(peek, area.clientHeight - section.offsetHeight));
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(section);
    observer.observe(area);
    return () => observer.disconnect();
  }, [sectionRef, scrollRef, peek]);
  return top;
}

/*
 * Keeps the stack visible (owner, 2026-12-08): a page taller than the screen scrolls up past its stop line, and used
 * to cover the edges of the pages under it. Whatever of it rises above its own stop line is cut off (with rounded
 * corners), so every earlier page's edge always shows above it, layer on layer. Set straight on the element on each
 * scroll (no re-render).
 */
function useStackClip(sectionRef: RefObject<HTMLElement | null>, scrollRef: RefObject<HTMLElement | null>, peek: number, isOff: boolean) {
  useEffect(() => {
    const section = sectionRef.current;
    const area = scrollRef.current;
    if (!section || !area || isOff) return;
    const clip = () => {
      const above = peek - (section.getBoundingClientRect().top - area.getBoundingClientRect().top);
      section.style.clipPath = above > 0 ? `inset(${above}px 0 0 0 round 28px 28px 0 0)` : '';
    };
    clip();
    area.addEventListener('scroll', clip, { passive: true });
    window.addEventListener('resize', clip);
    return () => {
      area.removeEventListener('scroll', clip);
      window.removeEventListener('resize', clip);
    };
  }, [sectionRef, scrollRef, peek, isOff]);
}

/** Turns true once the element first shows in the scroll area (the page's content then rises into place). */
function useRevealed(ref: RefObject<HTMLElement | null>, scrollRef: RefObject<HTMLElement | null>) {
  // A browser without IntersectionObserver shows the content at once.
  const [isRevealed, setIsRevealed] = useState(() => typeof IntersectionObserver === 'undefined');
  useEffect(() => {
    const element = ref.current;
    if (!element || isRevealed) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) setIsRevealed(true);
      },
      { root: scrollRef.current, threshold: 0.12 },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [ref, scrollRef, isRevealed]);
  return isRevealed;
}

/*
 * The landing is the first thing every visitor sees: a part whose data cannot be drawn (a field missing in the
 * database) is left out on its own, never taking the whole site down with it (2026-12-08).
 */
class PageErrorBoundary extends Component<{ children: ReactNode }, { hasFailed: boolean }> {
  state = { hasFailed: false };
  static getDerivedStateFromError() {
    return { hasFailed: true };
  }
  componentDidCatch(error: unknown) {
    console.error('Landing page section failed to render', error);
  }
  render() {
    return this.state.hasFailed ? null : this.props.children;
  }
}

/*
 * Each page after the banner gets its own very light brand tint (5% at the top fading to 2%: owner, 2026-12-08), in turn, so one can tell where a page starts
 * (owner, 2026-12-08): green, blue, yellow, pink, red, then again. Drawn over white so the page stays opaque.
 */
const PAGE_TINTS = [
  'from-brand-green/5 to-brand-green/2',
  'from-brand-blue/5 to-brand-blue/2',
  'from-brand-yellow/5 to-brand-yellow/2',
  'from-brand-pink/5 to-brand-pink/2',
  'from-brand-red/5 to-brand-red/2',
];

/** How far down each page stops, so the tops of the pages under it stay in sight as a stack. */
const PEEK_PX = 10;
const MAX_PEEK_PAGES = 12;

/**
 * One stacked page: the first (the banner) sits flat; the others come up with a light brand tint, a rounded top and
 * the app's border (no shadow). `isPlain` leaves the tint off one page: the brand page (logo, name, tagline) stays
 * plain white so the logo sits on a clean surface (owner, 2026-12-19); every other page keeps its colour.
 */
export function LandingPage({
  scrollRef,
  index,
  isFirst = false,
  isPlain = false,
  children,
}: {
  scrollRef: RefObject<HTMLElement | null>;
  index: number;
  isFirst?: boolean;
  isPlain?: boolean;
  children: ReactNode;
}) {
  const sectionRef = useRef<HTMLElement>(null);
  const peek = Math.min(index, MAX_PEEK_PAGES) * PEEK_PX;
  const top = useStackTop(sectionRef, scrollRef, peek);
  const isRevealed = useRevealed(sectionRef, scrollRef);
  useStackClip(sectionRef, scrollRef, peek, isFirst);
  return (
    <section
      ref={sectionRef}
      data-landing-page
      style={{ top, zIndex: index + 1, minHeight: `calc(100% - ${peek}px)` }}
      className={`sticky flex w-full flex-col ${isFirst ? 'bg-surface' : 'rounded-t-[28px] border-x border-t border-line bg-white'}`}
    >
      {!isFirst && !isPlain && (
        <span className={`pointer-events-none absolute inset-0 rounded-t-[28px] bg-gradient-to-b ${PAGE_TINTS[(index - 1) % PAGE_TINTS.length]}`} aria-hidden />
      )}
      <div
        className={`relative flex min-h-full flex-1 flex-col transition-[opacity,transform] duration-700 ease-out motion-reduce:transition-none ${
          isFirst || isRevealed ? 'translate-y-0 opacity-100' : 'translate-y-[48px] opacity-0'
        }`}
      >
        {isFirst ? children : <PageErrorBoundary>{children}</PageErrorBoundary>}
      </div>
    </section>
  );
}

/** Under the banner: a large round arrow in the brand gradient's stroke (like the chat's +), gently bobbing. */
export function NextPageButton({ onClick }: { onClick: () => void }) {
  const t = useT();

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={t('There is more below')}
      // A 1px gradient ring (plus-outline draws 2px; the owner wants every border 1px).
      // No glow behind it: plus-outline's drop-shadow is dropped here (owner, 2026-12-10).
      style={{ borderWidth: 1, filter: 'none' }}
      className="plus-outline mx-auto mt-[20px] flex size-[60px] shrink-0 cursor-pointer items-center justify-center rounded-full motion-safe:animate-bounce"
    >
      <HugeiconsIcon icon={ArrowDown01Icon} size={30} strokeWidth={2} />
    </button>
  );
}

/** A page's frame: an optional label on top, the content in a readable column, centred in the page's height. */
function PageBody({ eyebrow, isCentered = false, children }: { eyebrow?: string; isCentered?: boolean; children: ReactNode }) {
  return (
    <div className="flex min-h-full flex-1 flex-col px-[16px] py-[32px] sm:px-[32px] sm:py-[48px]">
      <span className="mx-auto mb-[24px] h-[4px] w-[44px] shrink-0 rounded-full bg-line" aria-hidden />
      <div className={`mx-auto my-auto flex w-full max-w-[760px] flex-col gap-[20px] ${isCentered ? 'items-center' : ''}`}>
        {eyebrow && <SectionHeading eyebrow={eyebrow} />}
        {children}
      </div>
    </div>
  );
}

function LandingReviews() {
  const { data: reviews = [], isLoading } = useCompanyReviews();
  const average = reviews.length > 0 ? reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length : 0;
  return (
    <PageBody>
      <div className="flex items-end justify-between gap-[8px]">
        <SectionHeading eyebrow="App reviews" />
        {reviews.length > 0 && (
          <span className="flex items-center gap-[6px] text-[14px] font-semibold text-ink">
            <ReviewStars rating={Math.round(average)} className="text-[14px]" />
            {average.toFixed(1)} ({reviews.length})
          </span>
        )}
      </div>
      {isLoading ? (
        <Skeleton className="h-[160px] w-full rounded-[12px]" />
      ) : (
        <ul className="grid grid-cols-1 gap-[12px] md:grid-cols-2">
          {reviews.map((review) => (
            <CompanyReviewCard key={review.id} review={review} />
          ))}
        </ul>
      )}
    </PageBody>
  );
}

/*
 * Which page one is on, and how many there are (owner, 2026-12-08): a column of dots on the right edge, the
 * current one long and in the pink → red gradient (owner, 2026-12-19). A dot takes one to its page.
 */
export function LandingProgress({ scrollRef, count }: { scrollRef: RefObject<HTMLElement | null>; count: number }) {
  const t = useT();
  const [current, setCurrent] = useState(0);
  // Where each page starts in the scroll (the pages are in normal flow, so it is the heights before it).
  const startsOf = (area: HTMLElement) => {
    const heights = Array.from(area.querySelectorAll<HTMLElement>('[data-landing-page]')).map((page) => page.offsetHeight);
    return heights.map((_, index) => heights.slice(0, index).reduce((sum, height) => sum + height, 0));
  };
  useEffect(() => {
    const area = scrollRef.current;
    if (!area) return;
    const onScroll = () => {
      const starts = startsOf(area);
      const line = area.scrollTop + area.clientHeight * 0.4;
      let index = 0;
      starts.forEach((start, i) => {
        if (start <= line) index = i;
      });
      setCurrent(index);
    };
    onScroll();
    area.addEventListener('scroll', onScroll, { passive: true });
    return () => area.removeEventListener('scroll', onScroll);
  }, [scrollRef, count]);

  if (count < 2) return null;
  const goTo = (index: number) => {
    const area = scrollRef.current;
    if (area) area.scrollTo({ top: startsOf(area)[index] ?? 0, behavior: 'smooth' });
  };
  return (
    <nav aria-label={t('Pages')} className="absolute right-[6px] top-1/2 z-50 flex -translate-y-1/2 flex-col items-center gap-[6px] sm:right-[12px]">
      {Array.from({ length: count }, (_, index) => (
        <button
          key={index}
          type="button"
          onClick={() => goTo(index)}
          aria-label={`Page ${index + 1} of ${count}`}
          aria-current={index === current ? 'true' : undefined}
          style={index === current ? PAGER_DOT_ACTIVE_STYLE : undefined}
          className={`w-[6px] cursor-pointer rounded-full transition-all duration-300 ${index === current ? `h-[22px] ${PAGER_DOT_ACTIVE}` : `h-[6px] ${PAGER_DOT_IDLE_HOVER}`}`}
        />
      ))}
    </nav>
  );
}

/*
 * The landing's last page, the website's footer (owner, 2026-12-08, after their sample): the full logo, every
 * information page (each its own public address), SSLCommerz's long "Pay With" banner (the compact one on a narrow
 * screen), ©, and the store badges that have a link.
 */
function LandingFooter({ companyName, app }: { companyName: string; app: CompanyShowcase['app'] }) {
  const t = useT();

  return (
    <PageBody>
      <footer className="flex w-full flex-col gap-[28px]">
        <Image src="/brand/full-logo.svg" alt={companyName || 'SupeerApp'} width={121} height={24} className="h-[32px] w-auto self-start" />
        <nav aria-label={t('Website pages')} className="grid grid-cols-1 gap-x-[24px] gap-y-[10px] min-[480px]:grid-cols-2">
          {FOOTER_PAGES.map((page) => (
            <a key={page.key} href={SITE_PAGE_PATH[page.key]} className="text-[14px] font-semibold text-ink hover:text-primary hover:underline">
              {t(page.label)}
            </a>
          ))}
        </nav>
        <PaymentBanner />
        <div className="flex flex-col gap-[16px] border-t border-line pt-[20px] sm:flex-row sm:items-center sm:justify-between">
          <p className="text-[13px] font-medium text-muted">
            {copyrightLine(companyName)}
          </p>
          {(app.appStoreUrl || app.playStoreUrl) && (
            <div className="flex shrink-0 items-center gap-[12px]">
              {app.appStoreUrl && <AppStoreBadge />}
              {app.playStoreUrl && <GooglePlayBadge />}
            </div>
          )}
        </div>
      </footer>
    </PageBody>
  );
}
