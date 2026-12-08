import type { Metadata } from 'next';
import { PublicSitePage } from '@/components/site/PublicSitePage';
import { BRAND_NAME } from '@/lib/brand';

/* Public information page (lib/site-page-links.ts): written in Settings, opened without logging in. */
export const metadata: Metadata = { title: 'Refund & Cancellation Policy | ' + BRAND_NAME };

export default function Page() {
  return <PublicSitePage pageKey="REFUND" />;
}
