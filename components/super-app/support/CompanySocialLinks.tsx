'use client';

import { HugeiconsIcon, IconSvgElement } from '@hugeicons/react';
import { Facebook01Icon, Globe02Icon, InstagramIcon, Linkedin01Icon, NewTwitterIcon, TelegramIcon, TiktokIcon, WhatsappIcon, YoutubeIcon } from '@hugeicons/core-free-icons';
import { CompanyShowcase, SOCIAL_NETWORKS, SocialNetwork } from '@/lib/company-showcase';
import { useT } from '@/lib/i18n';

export const SOCIAL_LABEL: Record<SocialNetwork, string> = {
  facebook: 'Facebook',
  youtube: 'YouTube',
  instagram: 'Instagram',
  tiktok: 'TikTok',
  linkedin: 'LinkedIn',
  x: 'X (Twitter)',
  whatsapp: 'WhatsApp',
  telegram: 'Telegram',
  website: 'Website',
};

export const SOCIAL_ICON: Record<SocialNetwork, IconSvgElement> = {
  facebook: Facebook01Icon,
  youtube: YoutubeIcon,
  instagram: InstagramIcon,
  tiktok: TiktokIcon,
  linkedin: Linkedin01Icon,
  x: NewTwitterIcon,
  whatsapp: WhatsappIcon,
  telegram: TelegramIcon,
  website: Globe02Icon,
};

/*
 * How many icons stand in one column beside the logo (owner, 2026-12-18): up to four make a single column; more than
 * that split into two even columns, the taller one first. 4 = 4, 5 = 3 + 2, 6 = 3 + 3, 7 = 4 + 3, 8 = 4 + 4. This
 * replaces a full column of six with a stub of two beside it.
 */
const columnRows = (count: number) => (count <= 4 ? count : Math.ceil(count / 2));

/*
 * The company's social media, one small round icon per network that has a link, stacked down the right side beside
 * the logo in one or two even columns. Nothing shows when no link is set. Each opens in a new tab.
 */
export function CompanySocialLinks({ social, layout = 'column' }: { social: CompanyShowcase['social']; layout?: 'column' | 'row' }) {
  const t = useT();
  const links = SOCIAL_NETWORKS.filter((network) => social[network]);
  if (links.length === 0) return null;
  // `row` (the logged-out landing, owner 2026-12-08): one centred line under the logo, larger icons, no shadow.
  const isRow = layout === 'row';
  return (
    <nav
      aria-label={t('Social media')}
      style={isRow ? undefined : { gridTemplateRows: `repeat(${columnRows(links.length)}, auto)` }}
      className={isRow ? 'flex flex-wrap justify-center gap-[10px]' : 'grid grid-flow-col justify-end gap-[8px]'}
    >
      {links.map((network) => (
        <a
          key={network}
          href={social[network] ?? undefined}
          target="_blank"
          rel="noopener noreferrer"
          title={SOCIAL_LABEL[network]}
          aria-label={SOCIAL_LABEL[network]}
          // Quiet by default (owner, 2026-12-18): the row must not shout louder than the company's name above it.
          className={`flex items-center justify-center rounded-full border border-line bg-white text-muted transition-colors hover:border-chip hover:text-ink ${isRow ? 'size-[38px]' : 'size-[34px] shadow-sm'}`}
        >
          <HugeiconsIcon icon={SOCIAL_ICON[network]} size={isRow ? 19 : 18} strokeWidth={1.8} />
        </a>
      ))}
    </nav>
  );
}
