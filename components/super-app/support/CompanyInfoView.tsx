'use client';

import { ReactNode } from 'react';
import { Skeleton } from '@/components/ui/Skeleton';
import { useQuery } from '@tanstack/react-query';
import { HugeiconsIcon } from '@hugeicons/react';
import { AppStoreIcon, PlayStoreIcon } from '@hugeicons/core-free-icons';
import { SupportAvatar } from './SupportAvatar';
import { SectionHeading, ShowcaseApp, ShowcaseHotline, ShowcaseHowItWorks, ShowcaseStats, ShowcaseStories, ShowcaseWhyUs } from './CompanyShowcaseView';
import { showcaseOf } from '@/lib/company-showcase';
import { CompanyAbout, CompanyContactCard, CompanyDrawerFooter, CompanyPageKey, CompanyPageTabs, CompanyQuickContact } from './CompanyPolicies';
import { COMPANY_REVIEWS_QUERY_KEY, CompanyProfile, CompanyReview, ReviewSource, companyReviewsService } from '@/services/company-profile.service';

export const REVIEW_SOURCE_LABEL: Record<ReviewSource, string> = { PLAY_STORE: 'Google Play', APP_STORE: 'App Store' };
const REVIEW_SOURCE_ICON = { PLAY_STORE: PlayStoreIcon, APP_STORE: AppStoreIcon } as const;

export const formatReviewDate = (isoDate: string) =>
  new Date(isoDate).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });

export function ReviewStars({ rating, className = 'text-[14px]' }: { rating: number; className?: string }) {
  return (
    <span className={`font-semibold text-[#f5a524] ${className}`} aria-label={`${rating} out of 5`}>
      {'★'.repeat(rating)}
      <span className="text-muted/50">{'★'.repeat(Math.max(0, 5 - rating))}</span>
    </span>
  );
}

/*
 * One store review: picture, name, stars, date, which store, and the words. `actions` holds the admin's edit /
 * delete.
 *
 * A white card with a 1px border, like every other card in the drawer: grey blocks stacked on a white panel read
 * as holes in the page rather than as cards (owner, 2026-12-19). The store and the date sit on one quiet line
 * under the name instead of taking a third line of their own.
 */
export function CompanyReviewCard({ review, actions }: { review: CompanyReview; actions?: ReactNode }) {
  return (
    <li className="flex flex-col gap-[10px] rounded-[16px] border border-line bg-white p-[14px]">
      <div className="flex items-start gap-[10px]">
        <SupportAvatar name={review.reviewerName} photo={review.reviewerPhotoUrl} sizeClass="size-[40px]" />
        <div className="flex min-w-0 flex-1 flex-col gap-[2px]">
          <span className="flex items-center gap-[6px]">
            <span className="truncate text-[14px] font-semibold text-ink">{review.reviewerName}</span>
            <ReviewStars rating={review.rating} className="text-[12px]" />
          </span>
          <span className="flex flex-wrap items-center gap-x-[6px] text-[12px] font-medium text-muted">
            <HugeiconsIcon icon={REVIEW_SOURCE_ICON[review.source] ?? PlayStoreIcon} size={13} strokeWidth={1.8} className="shrink-0" />
            {REVIEW_SOURCE_LABEL[review.source] ?? review.source}
            <span aria-hidden>·</span>
            {formatReviewDate(review.reviewedAt)}
          </span>
        </div>
        {actions}
      </div>
      <p className="whitespace-pre-wrap break-words text-[14px] leading-[1.55] text-ink">{review.text}</p>
    </li>
  );
}

export function useCompanyReviews() {
  return useQuery({ queryKey: COMPANY_REVIEWS_QUERY_KEY, queryFn: companyReviewsService.list, staleTime: 5 * 60 * 1000, retry: 1 });
}

/*
 * The company's info as members (and visitors) see it in the Support drawer, top to bottom in the order people decide
 * to trust a service: who we are (with call / email at hand and one tab per information page: owner, 2026-12-08, a tab
 * opens the page in the middle chat area through onOpenPage) → our numbers → why choose us → how it works → client
 * stories → store reviews → about us → how to reach us → get the app → call us → the website's links and payment
 * methods. A section an admin has not filled is left out. The admin's Company Profile shows the very same view as its
 * preview (no onOpenPage: the tabs do not open there).
 */
export function CompanyInfoView({ profile, onOpenPage, onOpenHome }: { profile: CompanyProfile; onOpenPage?: (key: CompanyPageKey) => void; onOpenHome?: () => void }) {
  const { data: reviews = [], isLoading } = useCompanyReviews();
  const average = reviews.length > 0 ? reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length : 0;
  const showcase = showcaseOf(profile.showcase);

  return (
    /* 32px between sections, not 56: a gap that wide stops reading as "a new part" and starts reading as the page
       having ended (CLAUDE.md: 24-32px between groups; owner, 2026-12-19). */
    <div className="flex w-full flex-col gap-[32px]">
      <div className="flex w-full flex-col items-center gap-[6px] text-center">
        {/* Name and tagline come from the database: a skeleton until they are there, never a made-up default
            (owner, 2026-12-17). */}
        <h2 className="text-[22px] font-semibold tracking-[-0.44px] text-ink">{profile.name || <Skeleton className="h-[18px] w-[160px] rounded-[4px]" />}</h2>
        <p className="text-[14px] font-normal leading-relaxed text-muted">{profile.tagline || <Skeleton className="h-[12px] w-[220px] rounded-[4px]" />}</p>
      </div>
      <CompanyQuickContact hotline={showcase.hotline.phone} whatsapp={showcase.social.whatsapp} />
      <CompanyPageTabs onOpen={onOpenPage} />

      <ShowcaseStats stats={showcase.stats} />
      <ShowcaseWhyUs whyUs={showcase.whyUs} />
      <ShowcaseHowItWorks howItWorks={showcase.howItWorks} />
      <ShowcaseStories stories={showcase.stories} />

      {(isLoading || reviews.length > 0) && (
        <section className="flex w-full flex-col gap-[12px]">
          <div className="flex items-end justify-between gap-[8px]">
            <SectionHeading eyebrow="App reviews" />
            {reviews.length > 0 && (
              <span className="flex shrink-0 items-center gap-[6px] text-[13px] font-semibold text-ink">
                <ReviewStars rating={Math.round(average)} className="text-[13px]" />
                {average.toFixed(1)} ({reviews.length})
              </span>
            )}
          </div>
          {isLoading ? (
            /* A skeleton in the shape of the cards, not a line of wording (owner's rule). */
            <Skeleton className="h-[120px] w-full rounded-[16px]" />
          ) : (
            <ul className="flex flex-col gap-[10px]">
              {reviews.map((review) => (
                <CompanyReviewCard key={review.id} review={review} />
              ))}
            </ul>
          )}
        </section>
      )}

      {/* "About us" is About Us' opening text (Settings → About Us); the old company "about" until it is written. */}
      <CompanyAbout fallback={profile.bio?.trim() || ''} onOpen={onOpenPage} />
      <CompanyContactCard onOpen={onOpenPage} />

      <ShowcaseApp app={showcase.app} />
      <ShowcaseHotline hotline={showcase.hotline} whatsapp={showcase.social.whatsapp} />
      <CompanyDrawerFooter onOpenHome={onOpenHome} />
    </div>
  );
}
