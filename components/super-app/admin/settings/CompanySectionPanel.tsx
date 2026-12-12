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
    name: 'সাপোর্ট',
    hint: 'সাপোর্ট চ্যাটের ছবি, হেড ও সাব-হেড',
    parts: ['support'] as ShowcasePart[],
    note: 'কাস্টমার, প্রোভাইডার ও টেকনিশিয়ান তাঁদের Support চ্যাটের উপরে আর চ্যাট লিস্টে এটাই দেখেন। কোনো ঘর ফাঁকা রাখলে সেখানে কোম্পানি প্রোফাইলের লোগো, নাম বা ট্যাগলাইন দেখাবে।',
  },
  APP: {
    name: 'অ্যাপ ডাউনলোড',
    hint: 'Google Play আর App Store-এর লিংক',
    parts: ['app'] as ShowcasePart[],
    note: 'Support-এ অ্যাপ ডাউনলোডের অংশ। লিংক না দিলে সেই স্টোরের বোতাম দেখাবে না।',
  },
  SECTIONS: {
    name: 'সাপোর্ট পেজের সেকশন',
    hint: 'সংখ্যা, কেন আমরা, কিভাবে কাজ করে, গ্রাহকের কথা',
    parts: ['stats', 'whyUs', 'howItWorks', 'stories'] as ShowcasePart[],
    note: 'সবাই (লগ ইন ছাড়াও) Support খুললে ডানে এগুলো এই ক্রমে দেখে। যে সেকশন ফাঁকা থাকবে, সেটা দেখাবে না।',
  },
  REVIEWS: {
    name: 'স্টোর রিভিউ',
    hint: 'Google Play / App Store থেকে নেওয়া রিভিউ',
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
  if (isError || !data) return <p className="text-[14px] font-medium text-[#d64545]">হটলাইন আর সোশ্যাল মিডিয়া আনা যায়নি।</p>;
  return (
    <CompanyShowcaseEditor
      key={JSON.stringify(data.showcase ?? null)}
      profile={data}
      parts={['hotline', 'social']}
      title="হটলাইন ও সোশ্যাল মিডিয়া"
      hint="Support-এ দেখায়: হটলাইন শেষে কল করার বড় বোতাম, সোশ্যাল মিডিয়ার আইকন লোগোর পাশে। লিংক না দিলে সেই আইকন দেখাবে না। এর সেভ আলাদা।"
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
            {isError && <p className="text-[14px] font-medium text-[#d64545]">কোম্পানি প্রোফাইল আনা যায়নি।</p>}
            {/* Keyed by the saved showcase, so the form starts from the newest saved values. */}
            {data && <CompanyShowcaseEditor key={JSON.stringify(data.showcase ?? null)} profile={data} parts={info.parts} title={info.name} hint={info.note} />}
          </>
        )}
      </div>
    </SidePanelShell>
  );
}
