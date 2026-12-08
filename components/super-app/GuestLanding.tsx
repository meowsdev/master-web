'use client';

import { Component, ReactNode, RefObject, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { HugeiconsIcon } from '@hugeicons/react';
import { ArrowDown01Icon } from '@hugeicons/core-free-icons';
import { Skeleton } from '@/components/ui/Skeleton';
import { ProfilePhoto } from '@/components/modals/profile/ProfileView';
import { SitePageView } from '@/components/super-app/admin/site-pages/SitePageView';
import { showcaseOf } from '@/lib/company-showcase';
import { COMPANY_PROFILE_QUERY_KEY, companyProfileService } from '@/services/company-profile.service';
import { CompanyContactCard, CompanyQuickContact, useSitePage } from './support/CompanyPolicies';
import { CompanyReviewCard, ReviewStars, useCompanyReviews } from './support/CompanyInfoView';
import { SectionHeading, ShowcaseApp, ShowcaseHotline, ShowcaseHowItWorks, ShowcaseStats, ShowcaseStories, ShowcaseWhyUs } from './support/CompanyShowcaseView';
import { CompanySocialLinks } from './support/CompanySocialLinks';

/*
 * The logged-out landing's story under the login banner (owner, 2026-12-08): a round arrow under the banner says there
 * is more below; each scroll brings the next page up from the bottom, sliding over the one before, in the middle (chat)
 * area. Every part of the company's info gets its own page, in the order people decide to trust a service: who we are
 * (logo, name, tagline, social) → about us → our numbers → why choose us → how it works → customer stories → app
 * reviews → contact → get the app / call us. A part an admin has not filled is left out.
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

  const pages: (LandingPageItem | false)[] = [
    {
      id: 'brand',
      node: (
        <PageBody isCentered>
          {/* As in the Support drawer: the logo in the middle, the social icons down its right side. */}
          <div className="grid w-full max-w-[520px] grid-cols-[1fr_auto_1fr] items-start">
            <div className="col-start-2">
              <ProfilePhoto photoUrl={company.logoUrl} isLogo />
            </div>
            <div className="justify-self-end">
              <CompanySocialLinks social={showcase.social} />
            </div>
          </div>
          <div className="flex flex-col items-center gap-[8px] text-center">
            {company.name && <h2 className="text-[28px] font-bold tracking-[-0.6px] text-ink">{company.name}</h2>}
            {company.tagline && <p className="max-w-[520px] text-[16px] font-medium text-muted">{company.tagline}</p>}
          </div>
          <CompanyQuickContact hotline={showcase.hotline.phone} />
        </PageBody>
      ),
    },
    hasText(about.data) && {
      id: 'about',
      node: (
        <PageBody eyebrow="আমাদের সম্পর্কে">
          {about.data && <SitePageView page={{ ...about.data, contact: null }} />}
        </PageBody>
      ),
    },
    showcase.stats.length > 0 && { id: 'stats', node: <PageBody><ShowcaseStats stats={showcase.stats} /></PageBody> },
    (showcase.whyUs.items.length > 0 || Boolean(showcase.whyUs.imageUrl)) && { id: 'why-us', node: <PageBody><ShowcaseWhyUs whyUs={showcase.whyUs} /></PageBody> },
    (showcase.howItWorks.steps.length > 0 || Boolean(showcase.howItWorks.videoUrl)) && {
      id: 'how-it-works',
      node: <PageBody><ShowcaseHowItWorks howItWorks={showcase.howItWorks} /></PageBody>,
    },
    showcase.stories.items.length > 0 && { id: 'stories', node: <PageBody><ShowcaseStories stories={showcase.stories} /></PageBody> },
    reviews.length > 0 && { id: 'reviews', node: <LandingReviews /> },
    hasContact && { id: 'contact', node: <PageBody eyebrow="যোগাযোগ"><CompanyContactCard /></PageBody> },
    (Boolean(showcase.app.playStoreUrl || showcase.app.appStoreUrl) || Boolean(showcase.hotline.phone)) && {
      id: 'app',
      node: (
        <PageBody>
          <ShowcaseApp app={showcase.app} />
          <ShowcaseHotline hotline={showcase.hotline} />
        </PageBody>
      ),
    },
  ];
  return pages.filter((page): page is LandingPageItem => page !== false);
}

/*
 * A page that stays put once it reaches the top while the next one slides over it. A page taller than the area first
 * scrolls to its own end, then stays (its `top` is how much it is taller, negative), so nothing of it is ever hidden.
 */
function useStackTop(sectionRef: RefObject<HTMLElement | null>, scrollRef: RefObject<HTMLElement | null>) {
  const [top, setTop] = useState(0);
  useLayoutEffect(() => {
    const section = sectionRef.current;
    const area = scrollRef.current;
    if (!section || !area) return;
    const measure = () => setTop(Math.min(0, area.clientHeight - section.offsetHeight));
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(section);
    observer.observe(area);
    return () => observer.disconnect();
  }, [sectionRef, scrollRef]);
  return top;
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

/** One stacked page: the first (the banner) sits flat; the others come up white, with a rounded top and the app's border (no shadow: owner, 2026-12-08). */
export function LandingPage({
  scrollRef,
  index,
  isFirst = false,
  children,
}: {
  scrollRef: RefObject<HTMLElement | null>;
  index: number;
  isFirst?: boolean;
  children: ReactNode;
}) {
  const sectionRef = useRef<HTMLElement>(null);
  const top = useStackTop(sectionRef, scrollRef);
  const isRevealed = useRevealed(sectionRef, scrollRef);
  return (
    <section
      ref={sectionRef}
      style={{ top, zIndex: index + 1 }}
      className={`sticky flex min-h-full w-full flex-col ${isFirst ? 'bg-surface' : 'rounded-t-[28px] border-x border-t border-line bg-white'}`}
    >
      <div
        className={`flex min-h-full flex-1 flex-col transition-[opacity,transform] duration-700 ease-out motion-reduce:transition-none ${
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
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label="নিচে আরও আছে"
      // A 1px gradient ring (plus-outline draws 2px; the owner wants every border 1px).
      style={{ borderWidth: 1 }}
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
        <SectionHeading eyebrow="অ্যাপ রিভিউ" />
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
