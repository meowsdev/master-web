import Link from 'next/link';
import { SiteFooter } from '@/components/site/SiteFooter';
import { SiteTopBar } from '@/components/site/SiteTopBar';
import type { PartnerPage } from '@/services/partner-page.service';
import { PartnerIdentity } from './PartnerIdentity';
import { PartnerReviews } from './PartnerReviews';
import { PartnerSkills } from './PartnerSkills';
import { PartnerStats } from './PartnerStats';
import { VisitBeacon } from './VisitBeacon';

/**
 * A partner's public profile, the page they share to market themselves (owner, 2026-12-31).
 *
 * Read in this order: who they are, their numbers, the one thing to do (message them), what they do, what
 * clients said. The gradient is spent once, on that button -- nothing else on the page is loud.
 */
export function PartnerPageView({ profile }: { profile: PartnerPage }) {
  return (
    <div className="flex min-h-screen flex-col bg-surface" style={{ fontFamily: 'var(--font-brand)' }}>
      <SiteTopBar />
      <main className="mx-auto w-full max-w-[760px] flex-1 px-[16px] py-[32px] sm:py-[40px]">
        <PartnerIdentity profile={profile} />

        <div className="mt-[24px]">
          <PartnerStats profile={profile} />
        </div>

        {/*
          * The one loud thing. A visitor with no account is asked to join at the message, not before it.
          *
          * `?message=<userId>` carries which partner they came to write to, and the app reads it
          * (`hooks/useInboxDeepLink.ts`): it opens the thread with that partner straight away, asking a
          * visitor with no account to log in first and then opening it by itself.
          */}
        <div className="mx-auto mt-[24px] w-full max-w-[400px]">
          <Link
            href={`/?message=${encodeURIComponent(profile.userId)}`}
            className="flex h-[40px] w-full items-center justify-center rounded-[10px] bg-primary px-[20px] text-[14px] font-semibold text-white"
          >
            Message {profile.companyName || profile.name || 'this partner'}
          </Link>
        </div>

        <PartnerSkills skills={profile.skills} />
        <PartnerReviews reviews={profile.reviews} total={profile.reviewCount} />
      </main>
      <SiteFooter />
      <VisitBeacon visitId={profile.visitId} />
    </div>
  );
}
