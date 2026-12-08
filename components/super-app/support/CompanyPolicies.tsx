'use client';

import { useQuery } from '@tanstack/react-query';
import { HugeiconsIcon } from '@hugeicons/react';
import { ArrowRight01Icon, Call02Icon, Clock01Icon, LinkSquare02Icon, Location01Icon, Mail01Icon } from '@hugeicons/core-free-icons';
import { FOOTER_PAGES, SITE_PAGE_PATH } from '@/lib/site-page-links';
import { Skeleton } from '@/components/ui/Skeleton';
import { SitePageView } from '@/components/super-app/admin/site-pages/SitePageView';
import { TermsText } from '@/components/super-app/kyc/TermsText';
import { providerTermsService } from '@/services/provider-terms.service';
import { COMPANY_PROFILE_QUERY_KEY, companyProfileService } from '@/services/company-profile.service';
import { SitePage, SitePageKey, sitePagesService } from '@/services/site-pages.service';
import { useAuthStore } from '@/store/useAuthStore';
import { CompanyPageKey, useInfoPageStore } from '@/store/useInfoPageStore';
import { ChipRow } from '../ChipRow';
import { SectionHeading } from './CompanyShowcaseView';

export type { CompanyPageKey } from '@/store/useInfoPageStore';

/*
 * Company Info's information pages (owner, 2026-12-08), for everyone who opens the Support drawer (customers,
 * providers, technicians and logged-out visitors): one tab per written page near the top; a tab opens the page in the
 * middle (chat) area. At the very end, the website's links (each goes to that page's own public address) and how one
 * can pay. A page an admin has not written is left out. Settings' other entries are not repeated: the company profile,
 * numbers, stories, store reviews and app links already make up the drawer, and the login banner is only for visitors.
 */

const PAGE_STALE_MS = 5 * 60_000;

/** One Settings page for anyone (null: never written). Shared cache with the canvas and the public pages. */
export function useSitePage(key: SitePageKey) {
  return useQuery({ queryKey: ['site-page', key], queryFn: () => sitePagesService.getPublic(key), staleTime: PAGE_STALE_MS, retry: false });
}

function useProviderTerms(enabled: boolean) {
  return useQuery({ queryKey: ['provider-terms', 'public'], queryFn: providerTermsService.publicCurrent, staleTime: PAGE_STALE_MS, retry: false, enabled });
}

/** The tabs, in the order people look for them: who we are, how to reach us, then the rules, data, money, the visit. */
const PAGE_TABS: { key: CompanyPageKey; label: string }[] = [
  { key: 'ABOUT', label: 'আমাদের সম্পর্কে' },
  { key: 'CONTACT', label: 'যোগাযোগ' },
  { key: 'TERMS', label: 'শর্তাবলি' },
  { key: 'PRIVACY', label: 'প্রাইভেসি পলিসি' },
  { key: 'REFUND', label: 'রিফান্ড ও ক্যান্সেলেশন' },
  { key: 'DELIVERY', label: 'সার্ভিস ডেলিভারি' },
  // Providers, technicians and visitors who may join; a customer does not need them.
  { key: 'PROVIDER_TERMS', label: 'প্রোভাইডারের শর্তাবলি' },
  // About one's own account: logged in only.
  { key: 'DELETE_ACCOUNT', label: 'অ্যাকাউন্ট ডিলিট' },
];

/** The title of a page opened in the middle area. */
export const companyPageTitle = (key: CompanyPageKey) => PAGE_TABS.find((tab) => tab.key === key)?.label ?? 'Company Info';

const hasMore = (page: SitePage | null | undefined) => Boolean(page && page.sections.some((section) => section.heading.trim() || section.body.trim()));

/** Call and email, right under the name: the two ways to reach the company without scrolling. */
export function CompanyQuickContact({ hotline }: { hotline: string | null }) {
  const { data: contact, isLoading } = useSitePage('CONTACT');
  const phone = hotline || contact?.contact?.phone.trim() || null;
  const email = contact?.contact?.email.trim() || null;
  if (!phone && !email) return isLoading && !hotline ? <Skeleton className="h-[40px] w-full rounded-[10px]" /> : null;
  const linkClass = 'btn-outline-gradient flex h-[40px] min-w-0 flex-1 items-center justify-center gap-[8px] rounded-[10px] bg-white px-[12px] text-[14px] font-semibold text-ink';
  return (
    <div className="flex w-full gap-[8px]">
      {phone && (
        <a href={`tel:${phone}`} className={linkClass}>
          <HugeiconsIcon icon={Call02Icon} size={18} className="shrink-0" />
          <span className="truncate">কল করুন</span>
        </a>
      )}
      {email && (
        <a href={`mailto:${email}`} className={linkClass}>
          <HugeiconsIcon icon={Mail01Icon} size={18} className="shrink-0" />
          <span className="truncate">ইমেইল করুন</span>
        </a>
      )}
    </div>
  );
}

/** One tab per written page; the open one is lit. Without onOpen (the admin's preview) the tabs only show. */
export function CompanyPageTabs({ onOpen }: { onOpen?: (key: CompanyPageKey) => void }) {
  const role = useAuthStore((state) => state.activeRole ?? state.user?.role);
  const isLoggedIn = useAuthStore((state) => Boolean(state.user));
  const openKey = useInfoPageStore((state) => state.openKey);
  const showsProviderTerms = role !== 'CUSTOMER';
  const pages: Record<SitePageKey, ReturnType<typeof useSitePage>> = {
    ABOUT: useSitePage('ABOUT'),
    CONTACT: useSitePage('CONTACT'),
    TERMS: useSitePage('TERMS'),
    PRIVACY: useSitePage('PRIVACY'),
    REFUND: useSitePage('REFUND'),
    DELIVERY: useSitePage('DELIVERY'),
    DELETE_ACCOUNT: useSitePage('DELETE_ACCOUNT'),
  };
  const providerTerms = useProviderTerms(showsProviderTerms);

  const isShown = (key: CompanyPageKey) => {
    if (key === 'PROVIDER_TERMS') return showsProviderTerms && Boolean(providerTerms.data?.sections.length);
    if (key === 'DELETE_ACCOUNT' && !isLoggedIn) return false;
    return Boolean(pages[key].data);
  };
  const isLoading = Object.values(pages).some((page) => page.isLoading) || (showsProviderTerms && providerTerms.isLoading);
  if (isLoading) {
    return (
      <div className="flex w-full gap-[8px] overflow-hidden">
        {[96, 72, 80, 110].map((width) => (
          <Skeleton key={width} className="h-[36px] shrink-0 rounded-full" style={{ width }} />
        ))}
      </div>
    );
  }
  const tabs = PAGE_TABS.filter((tab) => isShown(tab.key)).map((tab) => ({ id: tab.key, label: tab.label }));
  if (tabs.length === 0) return null;
  return (
    <div className="w-full">
      <ChipRow chips={tabs} activeId={openKey} onSelect={(key) => onOpen?.(key)} label="তথ্য ও নীতিমালা" rowClassName="py-[4px]" />
    </div>
  );
}

/** "আমাদের সম্পর্কে": About Us' opening text, and the whole page (in the middle area) when it has more. */
export function CompanyAbout({ fallback, onOpen }: { fallback: string; onOpen?: (key: CompanyPageKey) => void }) {
  const { data: page, isLoading } = useSitePage('ABOUT');
  if (isLoading) return <Skeleton className="h-[96px] w-full rounded-[12px]" />;
  // Until About Us is written, the company's old "about" text still shows.
  const about = page?.intro.trim() || fallback;
  if (!about) return null;
  return (
    <section className="flex w-full flex-col gap-[10px]">
      <SectionHeading eyebrow="আমাদের সম্পর্কে" />
      <p className="whitespace-pre-wrap break-words text-[15px] leading-[24px] text-ink">{about}</p>
      {onOpen && hasMore(page) && <ReadMore label="পুরোটা পড়ুন" onClick={() => onOpen('ABOUT')} />}
    </section>
  );
}

/** Contact Us at a glance: office, phone, email, hours; the whole page when it says more. */
export function CompanyContactCard({ onOpen }: { onOpen?: (key: CompanyPageKey) => void }) {
  const { data: page, isLoading } = useSitePage('CONTACT');
  if (isLoading) return <Skeleton className="h-[140px] w-full rounded-[16px]" />;
  const contact = page?.contact;
  const rows = contact
    ? [
        { icon: Location01Icon, label: 'অফিস', value: contact.address.trim(), href: null },
        { icon: Call02Icon, label: 'ফোন', value: contact.phone.trim(), href: contact.phone.trim() ? `tel:${contact.phone.trim()}` : null },
        { icon: Mail01Icon, label: 'ইমেইল', value: contact.email.trim(), href: contact.email.trim() ? `mailto:${contact.email.trim()}` : null },
        { icon: Clock01Icon, label: 'সাপোর্টের সময়', value: contact.hours.trim(), href: null },
      ].filter((row) => row.value)
    : [];
  if (rows.length === 0) return null;
  return (
    <section className="flex w-full flex-col gap-[12px]">
      <SectionHeading eyebrow="যোগাযোগ" />
      <ul className="flex flex-col divide-y divide-line rounded-[16px] border border-line bg-white">
        {rows.map((row) => (
          <li key={row.label} className="flex items-start gap-[12px] px-[14px] py-[12px]">
            <span className="mt-[2px] flex size-[32px] shrink-0 items-center justify-center rounded-full chip-soft text-ink">
              <HugeiconsIcon icon={row.icon} size={16} />
            </span>
            <span className="flex min-w-0 flex-col">
              <span className="text-[12px] font-medium text-muted">{row.label}</span>
              {row.href ? (
                <a href={row.href} className="break-words text-[14px] font-semibold text-ink hover:text-primary">
                  {row.value}
                </a>
              ) : (
                <span className="whitespace-pre-line break-words text-[14px] font-semibold text-ink">{row.value}</span>
              )}
            </span>
          </li>
        ))}
      </ul>
      {onOpen && hasMore(page) && <ReadMore label="যোগাযোগের সব তথ্য" onClick={() => onOpen('CONTACT')} />}
    </section>
  );
}

function ReadMore({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="flex cursor-pointer items-center gap-[4px] self-start text-[14px] font-semibold text-primary hover:underline">
      {label}
      <HugeiconsIcon icon={ArrowRight01Icon} size={16} />
    </button>
  );
}

/** How customers can pay. Brand colours only where allowed (bKash, Nagad: CLAUDE.md). */
const PAYMENT_METHODS = [
  { name: 'bKash', className: 'text-[#e2136e]' },
  { name: 'Nagad', className: 'text-[#f6921e]' },
  { name: 'Visa / Mastercard', className: 'text-ink' },
  { name: 'Cash', className: 'text-ink' },
];

/*
 * The drawer's footer, at the very end (owner, 2026-12-08): the website's links (each goes straight to that page's own
 * public address, leaving the app), how one can pay, and ©.
 */
export function CompanyDrawerFooter() {
  const { data: company } = useQuery({ queryKey: COMPANY_PROFILE_QUERY_KEY, queryFn: companyProfileService.get, staleTime: 5 * 60_000, retry: 1 });
  return (
    <footer className="flex w-full flex-col gap-[14px] border-t border-line pt-[20px]">
      <nav aria-label="ওয়েবসাইটের পেজ" className="grid grid-cols-2 gap-x-[16px] gap-y-[8px]">
        {FOOTER_PAGES.map((page) => (
          <a key={page.key} href={SITE_PAGE_PATH[page.key]} className="text-[13px] font-semibold text-ink hover:text-primary hover:underline">
            {page.label}
          </a>
        ))}
      </nav>
      <div className="flex flex-wrap items-center gap-[6px]">
        <span className="text-[12px] font-medium text-muted">পেমেন্ট:</span>
        {PAYMENT_METHODS.map((method) => (
          <span key={method.name} className={`rounded-[6px] border border-line px-[8px] py-[2px] text-[12px] font-bold ${method.className}`}>
            {method.name}
          </span>
        ))}
      </div>
      <p className="text-[12px] font-medium text-muted">
        © {new Date().getFullYear()} {company?.name ?? ''}
      </p>
    </footer>
  );
}

/** One page in full: the middle area's reader. When it was last changed, and its own public page to keep or share. */
export function CompanyPageContent({ pageKey }: { pageKey: CompanyPageKey }) {
  const isProviderTerms = pageKey === 'PROVIDER_TERMS';
  const sitePage = useQuery({
    queryKey: ['site-page', pageKey],
    queryFn: () => sitePagesService.getPublic(pageKey as SitePageKey),
    staleTime: PAGE_STALE_MS,
    retry: false,
    enabled: !isProviderTerms,
  });
  const providerTerms = useProviderTerms(isProviderTerms);
  const isLoading = isProviderTerms ? providerTerms.isLoading : sitePage.isLoading;
  const updatedAt = isProviderTerms ? providerTerms.data?.publishedAt : sitePage.data?.updatedAt;

  if (isLoading) {
    return (
      <div className="flex flex-col gap-[10px]">
        <Skeleton className="h-[22px] w-[200px] rounded-[4px]" />
        <Skeleton className="h-[80px] w-full rounded-[12px]" />
        <Skeleton className="h-[160px] w-full rounded-[12px]" />
      </div>
    );
  }
  const body = isProviderTerms ? providerTerms.data && <TermsText terms={providerTerms.data} /> : sitePage.data && <SitePageView page={sitePage.data} />;
  if (!body) return <p className="py-[24px] text-center text-[14px] font-medium text-muted">এই পেজটি এখনো লেখা হয়নি।</p>;
  return (
    <div className="flex flex-col gap-[12px]">
      {body}
      <div className="flex flex-wrap items-center justify-between gap-[8px]">
        {updatedAt && (
          <p className="text-[12px] font-medium text-muted">
            সর্বশেষ আপডেট: {new Date(updatedAt).toLocaleDateString('bn-BD-u-nu-latn', { day: 'numeric', month: 'long', year: 'numeric' })}
          </p>
        )}
        {!isProviderTerms && (
          <a href={SITE_PAGE_PATH[pageKey as SitePageKey]} target="_blank" rel="noreferrer" className="flex items-center gap-[4px] text-[13px] font-semibold text-primary hover:underline">
            <HugeiconsIcon icon={LinkSquare02Icon} size={16} />
            ওয়েবসাইটে খুলুন
          </a>
        )}
      </div>
    </div>
  );
}
