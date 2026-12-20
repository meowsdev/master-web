'use client';

import Image from 'next/image';
import { useT } from '@/lib/i18n';
import { useQuery } from '@tanstack/react-query';
import { HugeiconsIcon } from '@hugeicons/react';
import { ArrowRight01Icon, Call02Icon, Clock01Icon, LinkSquare02Icon, Location01Icon, Mail01Icon } from '@hugeicons/core-free-icons';
import { FOOTER_PAGES, SITE_PAGE_PATH } from '@/lib/site-page-links';
import { Skeleton } from '@/components/ui/Skeleton';
import { SitePageView } from '@/components/super-app/admin/site-pages/SitePageView';
import { copyrightLine } from '@/lib/copyright';
import { PaymentBanner } from '@/components/site/PaymentBanner';
import { TermsText } from '@/components/super-app/kyc/TermsText';
import { partnerTermsService } from '@/services/partner-terms.service';
import { COMPANY_PROFILE_QUERY_KEY, companyProfileService } from '@/services/company-profile.service';
import { SitePage, SitePageKey, sitePagesService } from '@/services/site-pages.service';
import { useAuthStore } from '@/store/useAuthStore';
import { CompanyPageKey, useInfoPageStore } from '@/store/useInfoPageStore';
import { ChipRow } from '../ChipRow';
import { CallButton, SectionHeading, WhatsAppButton, whatsappHref } from './CompanyShowcaseView';

export type { CompanyPageKey } from '@/store/useInfoPageStore';

/*
 * Company Info's information pages (owner, 2026-12-08), for everyone who opens the Support drawer (clients,
 * partners, specialists and logged-out visitors): one tab per written page near the top; a tab opens the page in the
 * middle (chat) area. At the very end, the website's links (each goes to that page's own public address) and how one
 * can pay. A page an admin has not written is left out. Settings' other entries are not repeated: the company profile,
 * numbers, stories, store reviews and app links already make up the drawer, and the login banner is only for visitors.
 */

const PAGE_STALE_MS = 5 * 60_000;

/** One Settings page for anyone (null: never written). Shared cache with the canvas and the public pages. */
export function useSitePage(key: SitePageKey) {
  return useQuery({ queryKey: ['site-page', key], queryFn: () => sitePagesService.getPublic(key), staleTime: PAGE_STALE_MS, retry: false });
}

function usePartnerTerms(enabled: boolean) {
  return useQuery({ queryKey: ['partner-terms', 'public'], queryFn: partnerTermsService.publicCurrent, staleTime: PAGE_STALE_MS, retry: false, enabled });
}

/** The tabs, in the order people look for them: who we are, how to reach us, then the rules, data, money, the visit. */
const PAGE_TABS: { key: CompanyPageKey; label: string }[] = [
  { key: 'ABOUT', label: 'About us' },
  { key: 'CONTACT', label: 'Contact' },
  { key: 'TERMS', label: 'Terms' },
  { key: 'PRIVACY', label: 'Privacy policy' },
  { key: 'REFUND', label: 'Refund and cancellation' },
  { key: 'DELIVERY', label: 'Service delivery' },
  // Partners, specialists and visitors who may join; a client does not need them.
  { key: 'PARTNER_TERMS', label: 'Partner terms' },
  // About one's own account: logged in only.
  { key: 'DELETE_ACCOUNT', label: 'Delete account' },
];

/** The title of a page opened in the middle area. */
export const companyPageTitle = (key: CompanyPageKey) => PAGE_TABS.find((tab) => tab.key === key)?.label ?? 'Company Info';

const hasMore = (page: SitePage | null | undefined) => Boolean(page && page.sections.some((section) => section.heading.trim() || section.body.trim()));

/*
 * Right under the name, the two ways to reach the company at once (owner, 2026-12-08), side by side: a phone call (the
 * main action, in the brand gradient) and WhatsApp (white with a 1px gradient border). WhatsApp opens the link an admin
 * saved under the social links, or else a chat with the same phone number.
 */
export function CompanyQuickContact({ hotline, whatsapp }: { hotline: string | null; whatsapp?: string | null }) {
  const { data: contact, isLoading } = useSitePage('CONTACT');
  const phone = hotline || contact?.contact?.phone.trim() || null;
  const whatsappLink = whatsappHref(whatsapp, phone);
  if (!phone && !whatsappLink) return isLoading && !hotline ? <Skeleton className="h-[44px] w-full rounded-[10px]" /> : null;
  return (
    <div className="mx-auto flex w-full max-w-[400px] gap-[8px]">
      {phone && <CallButton phone={phone} />}
      {whatsappLink && <WhatsAppButton href={whatsappLink} />}
    </div>
  );
}

/** One tab per written page; the open one is lit. Without onOpen (the admin's preview) the tabs only show. */
export function CompanyPageTabs({ onOpen }: { onOpen?: (key: CompanyPageKey) => void }) {
  const t = useT();
  const role = useAuthStore((state) => state.activeRole ?? state.user?.role);
  const isLoggedIn = useAuthStore((state) => Boolean(state.user));
  const openKey = useInfoPageStore((state) => state.openKey);
  const showsPartnerTerms = role !== 'CLIENT';
  const pages: Record<SitePageKey, ReturnType<typeof useSitePage>> = {
    ABOUT: useSitePage('ABOUT'),
    CONTACT: useSitePage('CONTACT'),
    TERMS: useSitePage('TERMS'),
    PRIVACY: useSitePage('PRIVACY'),
    REFUND: useSitePage('REFUND'),
    DELIVERY: useSitePage('DELIVERY'),
    DELETE_ACCOUNT: useSitePage('DELETE_ACCOUNT'),
  };
  const partnerTerms = usePartnerTerms(showsPartnerTerms);

  const isShown = (key: CompanyPageKey) => {
    if (key === 'PARTNER_TERMS') return showsPartnerTerms && Boolean(partnerTerms.data?.sections?.length);
    if (key === 'DELETE_ACCOUNT' && !isLoggedIn) return false;
    return Boolean(pages[key].data);
  };
  const isLoading = Object.values(pages).some((page) => page.isLoading) || (showsPartnerTerms && partnerTerms.isLoading);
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
      <ChipRow chips={tabs} activeId={openKey} onSelect={(key) => onOpen?.(key)} label={t('Information and policies')} rowClassName="py-[4px]" />
    </div>
  );
}

/** "About us": About Us' opening text, and the whole page (in the middle area) when it has more. */
export function CompanyAbout({ fallback, onOpen }: { fallback: string; onOpen?: (key: CompanyPageKey) => void }) {
  const t = useT();
  const { data: page, isLoading } = useSitePage('ABOUT');
  if (isLoading) return <Skeleton className="h-[96px] w-full rounded-[12px]" />;
  // Until About Us is written, the company's old "about" text still shows.
  const about = page?.intro.trim() || fallback;
  if (!about) return null;
  return (
    <section className="flex w-full flex-col gap-[10px]">
      <SectionHeading eyebrow="About us" />
      <p className="whitespace-pre-wrap break-words text-[14px] leading-[1.7] text-ink">{about}</p>
      {onOpen && hasMore(page) && <ReadMore label={t('Read all of it')} onClick={() => onOpen('ABOUT')} />}
    </section>
  );
}

/** Contact Us at a glance: office, phone, email, hours; the whole page when it says more. */
export function CompanyContactCard({ onOpen }: { onOpen?: (key: CompanyPageKey) => void }) {
  const t = useT();
  const { data: page, isLoading } = useSitePage('CONTACT');
  if (isLoading) return <Skeleton className="h-[140px] w-full rounded-[16px]" />;
  const contact = page?.contact;
  const rows = contact
    ? [
        { icon: Location01Icon, label: 'Office', value: contact.address.trim(), href: null },
        { icon: Call02Icon, label: 'Phone', value: contact.phone.trim(), href: contact.phone.trim() ? `tel:${contact.phone.trim()}` : null },
        { icon: Mail01Icon, label: 'Email', value: contact.email.trim(), href: contact.email.trim() ? `mailto:${contact.email.trim()}` : null },
        { icon: Clock01Icon, label: 'Support hours', value: contact.hours.trim(), href: null },
      ].filter((row) => row.value)
    : [];
  if (rows.length === 0) return null;
  return (
    <section className="flex w-full flex-col gap-[12px]">
      <SectionHeading eyebrow="Contact" />
      <ul className="flex flex-col divide-y divide-line rounded-[16px] border border-line bg-white">
        {rows.map((row) => (
          <li key={row.label} className="flex items-start gap-[12px] px-[14px] py-[12px]">
            {/* A grey icon, not a tinted circle: four tinted circles down one card are four decorations, and the
                brand tint marks a chosen chip everywhere else (owner, 2026-12-19). */}
            <HugeiconsIcon icon={row.icon} size={18} strokeWidth={1.8} className="mt-[2px] shrink-0 text-muted" />
            <span className="flex min-w-0 flex-col gap-[1px]">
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
      {onOpen && hasMore(page) && <ReadMore label={t('All the contact details')} onClick={() => onOpen('CONTACT')} />}
    </section>
  );
}

function ReadMore({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="flex cursor-pointer items-center gap-[4px] self-start text-[13px] font-semibold text-primary hover:underline">
      {label}
      <HugeiconsIcon icon={ArrowRight01Icon} size={16} />
    </button>
  );
}

/*
 * The drawer's footer, at the very end (owner, 2026-12-08): the website's links (each goes straight to that page's own
 * public address, leaving the app), SSLCommerz's payment banner, and ©.
 */
export function CompanyDrawerFooter({ onOpenHome }: { onOpenHome?: () => void }) {
  const t = useT();
  const { data: company } = useQuery({ queryKey: COMPANY_PROFILE_QUERY_KEY, queryFn: companyProfileService.get, staleTime: 5 * 60_000, retry: 1 });
  const logo = <Image src="/brand/full-logo.svg" alt={company?.name || 'SupeerApp'} width={121} height={24} className="h-[24px] w-auto self-start" />;
  return (
    <footer className="flex w-full flex-col gap-[16px] border-t border-line pt-[24px]">
      {/* The full logo (mark + name), the same static file as the logged-out header. */}
      {onOpenHome ? (
        <button type="button" onClick={onOpenHome} aria-label={company?.name || 'SupeerApp'} className="w-fit cursor-pointer self-start rounded-[6px] transition-opacity hover:opacity-80">
          {logo}
        </button>
      ) : (
        logo
      )}
      <nav aria-label={t('Website pages')} className="grid grid-cols-2 gap-x-[16px] gap-y-[8px]">
        {FOOTER_PAGES.map((page) => (
          <a key={page.key} href={SITE_PAGE_PATH[page.key]} className="text-[13px] font-medium text-muted hover:text-primary hover:underline">
            {t(page.label)}
          </a>
        ))}
      </nav>
      {/* SSLCommerz's own Payment Channels banner, at the very end (owner, 2026-12-08). */}
      <PaymentBanner isCompactOnly />
      <p className="text-[12px] font-medium text-muted">
        {copyrightLine(company?.name)}
      </p>
    </footer>
  );
}

/** One page in full: the middle area's reader. When it was last changed, and its own public page to keep or share. */
export function CompanyPageContent({ pageKey }: { pageKey: CompanyPageKey }) {
  const t = useT();
  const isPartnerTerms = pageKey === 'PARTNER_TERMS';
  const sitePage = useQuery({
    queryKey: ['site-page', pageKey],
    queryFn: () => sitePagesService.getPublic(pageKey as SitePageKey),
    staleTime: PAGE_STALE_MS,
    retry: false,
    enabled: !isPartnerTerms,
  });
  const partnerTerms = usePartnerTerms(isPartnerTerms);
  const isLoading = isPartnerTerms ? partnerTerms.isLoading : sitePage.isLoading;
  const updatedAt = isPartnerTerms ? partnerTerms.data?.publishedAt : sitePage.data?.updatedAt;

  if (isLoading) {
    return (
      <div className="flex flex-col gap-[10px]">
        <Skeleton className="h-[22px] w-[200px] rounded-[4px]" />
        <Skeleton className="h-[80px] w-full rounded-[12px]" />
        <Skeleton className="h-[160px] w-full rounded-[12px]" />
      </div>
    );
  }
  const body = isPartnerTerms ? partnerTerms.data && <TermsText terms={partnerTerms.data} /> : sitePage.data && <SitePageView page={sitePage.data} />;
  if (!body) return <p className="py-[24px] text-center text-[14px] font-medium text-muted">{t('This page has not been written yet.')}</p>;
  return (
    <div className="flex flex-col gap-[12px]">
      {body}
      <div className="flex flex-wrap items-center justify-between gap-[8px]">
        {updatedAt && (
          <p className="text-[12px] font-medium text-muted">
            Last updated: {new Date(updatedAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}
          </p>
        )}
        {!isPartnerTerms && (
          <a href={SITE_PAGE_PATH[pageKey as SitePageKey]} target="_blank" rel="noreferrer" className="flex items-center gap-[4px] text-[13px] font-semibold text-primary hover:underline">
            <HugeiconsIcon icon={LinkSquare02Icon} size={16} />
            {t('Open on the website')}
          </a>
        )}
      </div>
    </div>
  );
}
