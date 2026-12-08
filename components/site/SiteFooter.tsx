'use client';

import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { Skeleton } from '@/components/ui/Skeleton';
import { FOOTER_PAGES, SITE_PAGE_PATH } from '@/lib/site-page-links';
import { COMPANY_PROFILE_QUERY_KEY, companyProfileService } from '@/services/company-profile.service';
import { sitePagesService } from '@/services/site-pages.service';

/** How customers can pay (owner's methods). Brand colours only where allowed (bKash, Nagad: CLAUDE.md). */
const PAYMENT_METHODS = [
  { name: 'bKash', className: 'text-[#e2136e]' },
  { name: 'Nagad', className: 'text-[#f6921e]' },
  { name: 'Visa / Mastercard', className: 'text-ink' },
  { name: 'Cash', className: 'text-ink' },
];

/*
 * The footer of every public information page (owner, 2026-12-08; not on the app's logged-out screen: inside the app
 * the Company Info drawer ends with these links instead): what SSLCommerz checks for. The company and how to reach it (Contact Us), links to every information page, how one can
 * pay, and ©. Read from the company profile and Contact Us; a skeleton while they load, nothing invented.
 */
export function SiteFooter() {
  const { data: company, isLoading: isCompanyLoading } = useQuery({ queryKey: COMPANY_PROFILE_QUERY_KEY, queryFn: companyProfileService.get, staleTime: 5 * 60_000, retry: 1 });
  const { data: contactPage, isLoading: isContactLoading } = useQuery({ queryKey: ['site-page', 'CONTACT'], queryFn: () => sitePagesService.getPublic('CONTACT'), staleTime: 5 * 60_000, retry: false });
  const contact = contactPage?.contact;
  const contactRows = contact ? [contact.address, contact.phone, contact.email].map((value) => value.trim()).filter(Boolean) : [];

  return (
    <footer className="shrink-0 border-t border-line bg-white px-[16px] py-[24px] text-ink sm:px-[48px]" style={{ fontFamily: 'var(--font-brand)' }}>
      <div className="mx-auto flex max-w-[1000px] flex-col gap-[20px]">
        <div className="flex flex-col gap-[20px] sm:flex-row sm:justify-between">
          <div className="flex max-w-[360px] flex-col gap-[6px]">
            {isCompanyLoading ? <Skeleton className="h-[18px] w-[140px] rounded-[4px]" /> : company?.name && <p className="text-[16px] font-semibold">{company.name}</p>}
            {isContactLoading ? (
              <Skeleton className="h-[40px] w-[220px] rounded-[4px]" />
            ) : (
              contactRows.map((row) => (
                <p key={row} className="whitespace-pre-line text-[13px] font-medium text-muted">
                  {row}
                </p>
              ))
            )}
          </div>
          <nav aria-label="তথ্য ও নীতিমালা" className="grid grid-cols-2 gap-x-[24px] gap-y-[8px] sm:grid-cols-2">
            {FOOTER_PAGES.map((page) => (
              <Link key={page.key} href={SITE_PAGE_PATH[page.key]} className="text-[13px] font-semibold text-ink hover:text-primary hover:underline">
                {page.label}
              </Link>
            ))}
          </nav>
        </div>
        <div className="flex flex-wrap items-center gap-[8px] border-t border-line pt-[16px]">
          <span className="text-[12px] font-medium text-muted">পেমেন্ট:</span>
          {PAYMENT_METHODS.map((method) => (
            <span key={method.name} className={`rounded-[6px] border border-line px-[8px] py-[2px] text-[12px] font-bold ${method.className}`}>
              {method.name}
            </span>
          ))}
          <span className="ml-auto text-[12px] font-medium text-muted">
            © {new Date().getFullYear()} {company?.name ?? ''}
          </span>
        </div>
      </div>
    </footer>
  );
}
