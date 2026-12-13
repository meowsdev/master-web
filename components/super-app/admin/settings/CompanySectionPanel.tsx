'use client';

import { useQuery } from '@tanstack/react-query';
import { SidePanelShell } from '@/components/modals/SidePanelShell';
import { CompanyReviewsManager } from '@/components/modals/profile/CompanyProfileEditor';
import { CompanyShowcaseEditor, ShowcasePart } from '@/components/modals/profile/CompanyShowcaseEditor';
import { LoadingState } from '@/components/ui/BrandLoader';
import { COMPANY_PROFILE_QUERY_KEY, companyProfileService } from '@/services/company-profile.service';

/*
 * Parts of the company profile, each its own row in Settings (owner, 2026-12-07: taken out of the one long company
 * profile editor). All of them show in members' Support drawer. The hotline and social media are edited inside
 * "Contact Us" (one contact row, owner 2026-12-07), through `CompanyContactEditor`.
 */
export const COMPANY_SECTIONS = {
  SUPPORT: {
    name: 'Support',
    hint: 'The support chat picture, heading and sub-heading',
    parts: ['support'] as ShowcasePart[],
<<<<<<< Updated upstream
    note: 'ক্লায়েন্ট, পার্টনার ও স্পেশালিস্ট তাঁদের Support চ্যাটের উপরে আর চ্যাট লিস্টে এটাই দেখেন। কোনো ঘর ফাঁকা রাখলে সেখানে কোম্পানি প্রোফাইলের লোগো, নাম বা ট্যাগলাইন দেখাবে।',
=======
    note: 'This is what clients, partners and specialists see above their Support chat and in the chat list. Any field left empty falls back to the company profile logo, name or tagline.',
>>>>>>> Stashed changes
  },
  APP: {
    name: 'App download',
    hint: 'The Google Play and App Store links',
    parts: ['app'] as ShowcasePart[],
    note: 'The app download section in Support. Without a link, that store\'s button does not show.',
  },
  SECTIONS: {
    name: 'Support page sections',
    hint: 'Numbers, why us, how it works, what clients say',
    parts: ['stats', 'whyUs', 'howItWorks', 'stories'] as ShowcasePart[],
    note: 'Everyone, logged in or not, sees these on the right in this order when they open Support. An empty section does not show.',
  },
  REVIEWS: {
    name: 'Store reviews',
    hint: 'Reviews taken from Google Play / the App Store',
    parts: [] as ShowcasePart[],
    note: '',
  },
} as const;

export type CompanySectionKey = keyof typeof COMPANY_SECTIONS;

export const isCompanySectionKey = (value: string | null): value is CompanySectionKey => Boolean(value && value in COMPANY_SECTIONS);

/** Hotline and social media links (company profile), shown inside the Contact Us page editor. */
export function CompanyContactEditor() {
  const { data, isLoading, isError } = useQuery({ queryKey: COMPANY_PROFILE_QUERY_KEY, queryFn: companyProfileService.get });
  if (isLoading) return <LoadingState />;
  if (isError || !data) return <p className="text-[14px] font-medium text-[#d64545]">The hotline and social media could not be fetched.</p>;
  return (
    <CompanyShowcaseEditor
      key={JSON.stringify(data.showcase ?? null)}
      profile={data}
      parts={['hotline', 'social']}
      title="Hotline and social media"
      hint="Shown in Support: the hotline as a large call button at the end, and the social media icons beside the logo. Without a link, that icon does not show. This section saves on its own."
    />
  );
}

export function CompanySectionPanel({ section, onClose }: { section: CompanySectionKey; onClose: () => void }) {
  const info = COMPANY_SECTIONS[section];
  const { data, isLoading, isError } = useQuery({ queryKey: COMPANY_PROFILE_QUERY_KEY, queryFn: companyProfileService.get, enabled: section !== 'REVIEWS' });

  return (
    <SidePanelShell title={info.name} onClose={onClose}>
      <div className="pb-[24px]">
        {section === 'REVIEWS' ? (
          <CompanyReviewsManager />
        ) : (
          <>
            {isLoading && <LoadingState />}
            {isError && <p className="text-[14px] font-medium text-[#d64545]">The company profile could not be fetched.</p>}
            {/* Keyed by the saved showcase, so the form starts from the newest saved values. */}
            {data && <CompanyShowcaseEditor key={JSON.stringify(data.showcase ?? null)} profile={data} parts={info.parts} title={info.name} hint={info.note} />}
          </>
        )}
      </div>
    </SidePanelShell>
  );
}
