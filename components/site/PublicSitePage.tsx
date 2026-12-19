'use client';

import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { Skeleton } from '@/components/ui/Skeleton';
import Image from 'next/image';
import { SitePageView } from '@/components/super-app/admin/site-pages/SitePageView';
import { SitePageKey, sitePagesService } from '@/services/site-pages.service';
import { SiteFooter } from './SiteFooter';
import { useT } from '@/lib/i18n';

const updatedText = (iso: string) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });

/*
 * One information page at its own public address (owner, 2026-12-08: /privacy-policy, /terms-and-conditions...),
 * opened without logging in, for SSLCommerz, Google Play / App Store, bKash, Nagad and anyone with the link. The text
 * is what an admin wrote in Settings, read fresh each visit; the footer links every other page.
 */
export function PublicSitePage({ pageKey }: { pageKey: SitePageKey }) {
  const t = useT();
  const { data: page, isLoading, isError } = useQuery({ queryKey: ['site-page', pageKey], queryFn: () => sitePagesService.getPublic(pageKey), retry: 1 });

  return (
    <div className="flex min-h-screen flex-col bg-surface" style={{ fontFamily: 'var(--font-brand)' }}>
      <header className="flex h-[64px] shrink-0 items-center justify-between border-b border-line bg-white px-[16px] sm:px-[48px]">
        <Link href="/" aria-label={t('Home')} className="flex items-center">
          {/* The full logo (mark + name), larger than the app header's (owner, 2026-12-08). */}
          <Image src="/brand/full-logo.svg" alt="SupeerApp" width={121} height={24} priority className="h-[36px] w-auto" />
        </Link>
        {/* The same button as Join Now: the pink -> red gradient, no shadow, a light sweeping across it. */}
        <Link
          href="/"
          className="btn-warm relative flex h-[40px] shrink-0 items-center justify-center overflow-hidden whitespace-nowrap rounded-[10px] px-[20px] text-[14px] font-semibold text-white transition-transform hover:scale-105"
          style={{ filter: 'none' }}
        >
          <span aria-hidden className="schedule-cta-shine pointer-events-none absolute inset-y-0 left-0 w-[30%] bg-gradient-to-r from-transparent via-white/35 to-transparent" />
          <span className="relative">{t('Go to the app')}</span>
        </Link>
      </header>
      <main className="mx-auto w-full max-w-[760px] flex-1 px-[16px] py-[24px] sm:py-[40px]">
        {isLoading ? (
          <div className="flex flex-col gap-[12px]">
            <Skeleton className="h-[28px] w-[260px] rounded-[6px]" />
            <Skeleton className="h-[120px] w-full rounded-[12px]" />
            <Skeleton className="h-[200px] w-full rounded-[12px]" />
          </div>
        ) : page ? (
          <>
            <SitePageView page={page} />
            {page.updatedAt && <p className="mt-[12px] text-[12px] font-medium text-muted">Last updated: {updatedText(page.updatedAt)}</p>}
          </>
        ) : (
          <p className="rounded-[12px] border border-line bg-white p-[24px] text-center text-[14px] font-medium text-muted">
            {isError ? t('This page cannot be opened right now. Try again shortly.') : t('This page is coming soon.')}
          </p>
        )}
      </main>
      <SiteFooter />
    </div>
  );
}
