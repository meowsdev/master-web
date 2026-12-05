'use client';

import { HugeiconsIcon, IconSvgElement } from '@hugeicons/react';
import { Facebook01Icon, Globe02Icon, InstagramIcon, Linkedin01Icon, NewTwitterIcon, TelegramIcon, TiktokIcon, WhatsappIcon, YoutubeIcon } from '@hugeicons/core-free-icons';
import { CompanyShowcase, SOCIAL_NETWORKS, SocialNetwork } from '@/lib/company-showcase';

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
 * The company's social media, one small round icon per network that has a link, stacked down the right side beside
 * the logo (a second column starts after six). Nothing shows when no link is set. Each opens in a new tab.
 */
export function CompanySocialLinks({ social }: { social: CompanyShowcase['social'] }) {
  const links = SOCIAL_NETWORKS.filter((network) => social[network]);
  if (links.length === 0) return null;
  return (
    <nav aria-label="Social media" className="grid grid-flow-col grid-rows-[repeat(6,auto)] justify-end gap-[8px]">
      {links.map((network) => (
        <a
          key={network}
          href={social[network] ?? undefined}
          target="_blank"
          rel="noopener noreferrer"
          title={SOCIAL_LABEL[network]}
          aria-label={SOCIAL_LABEL[network]}
          className="flex size-[34px] items-center justify-center rounded-full border border-line bg-white text-ink shadow-sm transition-transform hover:scale-105 hover:text-primary"
        >
          <HugeiconsIcon icon={SOCIAL_ICON[network]} size={18} strokeWidth={1.8} />
        </a>
      ))}
    </nav>
  );
}
