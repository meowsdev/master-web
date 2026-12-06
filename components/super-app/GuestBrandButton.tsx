'use client';

import Image from 'next/image';

/*
 * The logged-out header's brand: the full logo (mark + "SupeerApp", public/brand/full-logo.svg) where a signed-in
 * person sees their own photo and name. A click goes back to the home screen and opens Company Info, the same
 * drawer the Support chat opens (CompanyProfilePanel in app/page.tsx).
 */
export function GuestBrandButton({ onClick }: { onClick?: () => void }) {
  return (
    <button type="button" onClick={onClick} title="Company Info" aria-label="SupeerApp: company info" className="shrink-0 cursor-pointer transition-opacity hover:opacity-85">
      <Image src="/brand/full-logo.svg" alt="SupeerApp" width={120} height={24} priority />
    </button>
  );
}
