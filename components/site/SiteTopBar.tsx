'use client';

import Link from 'next/link';
import Image from 'next/image';
import { useT } from '@/lib/i18n';

/*
 * The top bar of every page outside the app: the full logo on the left, "Go to the app" on the right.
 *
 * It was written inside `PublicSitePage` and is now its own component, because the partner's public profile
 * page (`app/p/[username]`) wears the same bar and a second copy of it would be two bars to keep in step.
 */
export function SiteTopBar() {
  const t = useT();

  return (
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
  );
}
