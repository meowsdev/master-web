'use client';

import Image from 'next/image';
import { useT } from '@/lib/i18n';

/*
 * The logged-out header's brand: the full logo (mark + "SupeerApp", public/brand/full-logo.svg) where a signed-in
 * person sees their own photo and name. A click goes back to the home screen and closes the right-hand drawer
 * (owner, 2026-12-10); the rail's logo icon is the one that brings Company Info in.
 */
export function GuestBrandButton({ onClick }: { onClick?: () => void }) {
  const t = useT();
  return (
    <button type="button" onClick={onClick} title={t('Home')} aria-label={t('SupeerApp: home')} className="shrink-0 cursor-pointer transition-opacity hover:opacity-85">
      <Image src="/brand/full-logo.svg" alt="SupeerApp" width={120} height={24} priority />
    </button>
  );
}
