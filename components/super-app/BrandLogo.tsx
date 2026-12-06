import Image from 'next/image';

/*
 * The app's logo (rail and sidebar): always the brand's static mark, public/chat-list/brand-logo.svg. The company
 * logo an admin uploads on the Company Profile is not used here (owner's choice, 2026-12-06); it shows only in Support.
 */
export function BrandLogo({ size = 36, alt = 'Super App', priority = false }: { size?: number; alt?: string; priority?: boolean }) {
  return <Image src="/chat-list/brand-logo.svg" alt={alt} width={size} height={size} priority={priority} />;
}
