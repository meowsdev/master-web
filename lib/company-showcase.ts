import {
  CheckmarkBadge01Icon,
  Clock01Icon,
  CustomerSupportIcon,
  GloveIcon,
  HandSanitizerIcon,
  Home01Icon,
  MedicalMaskIcon,
  Shield01Icon,
  StarIcon,
  ThumbsUpIcon,
  Wallet01Icon,
  Wrench01Icon,
} from '@hugeicons/core-free-icons';
import type { IconSvgElement } from '@hugeicons/react';

/*
 * The company profile's showcase: the Support drawer's sections, all edited by an admin. Same shape and limits as the
 * backend (master-backend/src/modules/company-profile/company-showcase.ts), which cleans whatever is saved.
 */

export const SHOWCASE_ICONS = ['mask', 'support', 'sanitizer', 'glove', 'shield', 'verified', 'clock', 'wallet', 'star', 'home', 'tools', 'thumbsUp'] as const;
export type ShowcaseIcon = (typeof SHOWCASE_ICONS)[number];

/** Each allowed icon as a Hugeicon, with the name the admin sees in the picker. */
export const SHOWCASE_ICON: Record<ShowcaseIcon, { icon: IconSvgElement; label: string }> = {
  mask: { icon: MedicalMaskIcon, label: 'Mask' },
  support: { icon: CustomerSupportIcon, label: 'Support' },
  sanitizer: { icon: HandSanitizerIcon, label: 'Sanitizer' },
  glove: { icon: GloveIcon, label: 'Gloves' },
  shield: { icon: Shield01Icon, label: 'Safety' },
  verified: { icon: CheckmarkBadge01Icon, label: 'Verified' },
  clock: { icon: Clock01Icon, label: 'On time' },
  wallet: { icon: Wallet01Icon, label: 'Fair price' },
  star: { icon: StarIcon, label: 'Rating' },
  home: { icon: Home01Icon, label: 'Service at home' },
  tools: { icon: Wrench01Icon, label: 'Tools' },
  thumbsUp: { icon: ThumbsUpIcon, label: 'Guarantee' },
};

export interface ShowcaseStory {
  quote: string;
  name: string;
  role: string;
  photoUrl: string | null;
  videoUrl: string | null;
}

export interface CompanyShowcase {
  stats: { value: string; label: string }[];
  whyUs: { title: string; items: { icon: ShowcaseIcon; label: string }[]; imageUrl: string | null };
  howItWorks: { title: string; steps: { title: string; text: string }[]; videoUrl: string | null };
  stories: { title: string; items: ShowcaseStory[] };
  app: { title: string; text: string; playStoreUrl: string | null; appStoreUrl: string | null };
  /**
   * The Support chat's own face for a member (owner, 2026-12-12): the picture, the headline and the sub-head a
   * client, partner or specialist sees. Empty = the company profile's logo, name and tagline, as before.
   */
  support: {
    name: string;
    tagline: string;
    /** The same head and sub-head in Bangla (owner, 2026-12-29); empty = the English one is shown in both. */
    nameBn: string;
    taglineBn: string;
    logoUrl: string | null;
  };
  hotline: { text: string; phone: string | null };
  /** Social media pages: small icons beside the logo; a network without a link is not shown. */
  social: Record<SocialNetwork, string | null>;
  /**
   * The Custom order card after the packages, the same on every main service: its two lines (empty = the standard
   * wording), its background (#RRGGBB; null = white) and its picture (an upload; null = the standard icon). An admin
   * edits it from the card itself.
   */
  customCard: {
    title: string;
    subtitle: string;
    /**
     * The same two lines in Bangla (owner, 2026-12-29). The reader's language decides which pair the card shows;
     * an empty Bangla line falls back to the English one, so a card written in one language is never blank.
     */
    titleBn: string;
    subtitleBn: string;
    color: string | null;
    iconUrl: string | null;
  };
}

/** The networks an admin may link, in the order their icons show (the backend keeps the same list). */
export const SOCIAL_NETWORKS = ['facebook', 'youtube', 'instagram', 'tiktok', 'linkedin', 'x', 'whatsapp', 'telegram', 'website'] as const;
export type SocialNetwork = (typeof SOCIAL_NETWORKS)[number];

const EMPTY_SOCIAL = Object.fromEntries(SOCIAL_NETWORKS.map((network) => [network, null])) as Record<SocialNetwork, string | null>;

export const SHOWCASE_LIMITS = { stats: 4, whyUs: 6, steps: 5, stories: 10 } as const;

/** How long the Support chat's headline and sub-head may be (the backend cuts to the same lengths). */
export const SUPPORT_LIMITS = { name: 60, tagline: 120 } as const;

/**
 * How long each line of the showcase may be. The same numbers as the backend's `SHOWCASE_TEXT_LIMITS`, which cuts
 * anything longer while saving: the editor shows them as a counter so a typed line is never cut without warning
 * (owner, 2026-12-29). One Bangla sentence takes two to three times the characters an English one does.
 */
export const SHOWCASE_TEXT_LIMITS = {
  statValue: 20,
  statLabel: 60,
  /** The heading of a section (Why us, How it works, What clients say, Download the app). */
  heading: 120,
  whyUsItem: 120,
  stepTitle: 90,
  stepText: 300,
  storyQuote: 500,
  storyName: 60,
  storyRole: 80,
  appText: 200,
  hotlineText: 160,
} as const;

export const EMPTY_SHOWCASE: CompanyShowcase = {
  stats: [],
  whyUs: { title: '', items: [], imageUrl: null },
  howItWorks: { title: '', steps: [], videoUrl: null },
  stories: { title: '', items: [] },
  app: { title: '', text: '', playStoreUrl: null, appStoreUrl: null },
  support: { name: '', tagline: '', nameBn: '', taglineBn: '', logoUrl: null },
  hotline: { text: '', phone: null },
  social: EMPTY_SOCIAL,
  customCard: { title: '', subtitle: '', titleBn: '', subtitleBn: '', color: null, iconUrl: null },
};

/** A saved showcase, or the empty one (older backend, nothing saved yet), always with every section present. */
export const showcaseOf = (value: CompanyShowcase | null | undefined): CompanyShowcase => ({
  ...EMPTY_SHOWCASE,
  ...(value ?? {}),
  // An older backend has no social links: every network starts empty.
  social: { ...EMPTY_SOCIAL, ...(value?.social ?? {}) },
  // An older backend has no Custom card settings: the standard card.
  customCard: { ...EMPTY_SHOWCASE.customCard, ...(value?.customCard ?? {}) },
  // An older backend has no Support identity: the chat falls back to the company profile.
  support: { ...EMPTY_SHOWCASE.support, ...(value?.support ?? {}) },
});

/**
 * The YouTube video id of a youtu.be / youtube.com link (watch, shorts, embed, live; extras such as &t=, &list= or
 * ?si= from Share are ignored), or null.
 */
export function youtubeId(url: string | null | undefined): string | null {
  const id = rawYoutubeId(url);
  return id && /^[\w-]{6,20}$/.test(id) ? id : null;
}

function rawYoutubeId(url: string | null | undefined): string | null {
  if (!url) return null;
  try {
    const parsed = new URL(url);
    const host = parsed.hostname.replace(/^www\.|^m\./, '');
    if (host === 'youtu.be') return parsed.pathname.slice(1).split('/')[0] || null;
    if (host === 'youtube.com' || host === 'youtube-nocookie.com') {
      const fromQuery = parsed.searchParams.get('v');
      if (fromQuery) return fromQuery;
      const match = /^\/(shorts|embed|live)\/([\w-]+)/.exec(parsed.pathname);
      return match?.[2] ?? null;
    }
  } catch {
    return null;
  }
  return null;
}

/** A video's preview picture: YouTube's own thumbnail, or null for other links. */
export const videoThumbnail = (url: string | null | undefined) => {
  const id = youtubeId(url);
  return id ? `https://i.ytimg.com/vi/${id}/hqdefault.jpg` : null;
};
