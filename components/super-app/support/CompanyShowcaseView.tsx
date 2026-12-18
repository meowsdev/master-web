'use client';

import { ReactNode, useState } from 'react';
import { HugeiconsIcon } from '@hugeicons/react';
import { ArrowLeft01Icon, ArrowRight01Icon, Call02Icon, PlayIcon, QuoteDownIcon, WhatsappIcon } from '@hugeicons/core-free-icons';
import { CompanyShowcase, SHOWCASE_ICON, ShowcaseStory, videoThumbnail, youtubeId } from '@/lib/company-showcase';
import { SupportAvatar } from './SupportAvatar';
import { AppStoreBadge, GooglePlayBadge } from '../StoreBadges';
import { Skeleton } from '@/components/ui/Skeleton';

/*
 * The showcase sections of the company's Support drawer, each shown only once an admin has filled it. CompanyInfoView
 * places them top to bottom the way a visitor decides to trust a service:
 *   numbers (it is big and real) → why choose us (it is safe) → how it works (it is easy) → stories (people like me
 *   are happy) → [store reviews, about] → get the app / call us (what to do next).
 */

/*
 * A section's label and its heading (as on a landing page). The label is a small soft-tinted pill with a brand dot
 * (owner, 2026-12-08: no dash before it); the heading below it, a little larger. A label alone reads as the heading.
 */
export function SectionHeading({ eyebrow, title }: { eyebrow: string; title?: string }) {
  return (
    <div className="flex flex-col items-start gap-[8px]">
      <span className="chip-soft inline-flex items-center gap-[6px] rounded-full px-[10px] py-[4px] text-[12px] font-semibold text-ink">
        <span className="size-[6px] shrink-0 rounded-full bg-primary" aria-hidden />
        {eyebrow}
      </span>
      {title && <h3 className="text-[20px] font-bold leading-[1.35] tracking-[-0.4px] text-ink">{title}</h3>}
    </div>
  );
}

/*
 * The big numbers: partners, orders served, 5-star ratings... One white panel cut into cells by hairlines, two side by
 * side; an odd one out at the end takes the full width (3 = 2 + 1 wide, 5 = 2 + 2 + 1 wide). One frame around the lot
 * instead of a brand gradient around each card (owner, 2026-12-18: four rainbow frames read as noise, and the
 * gradient belongs to actions). The hairlines are the panel's own background showing through a 1px grid gap.
 */
export function ShowcaseStats({ stats }: { stats: CompanyShowcase['stats'] }) {
  if (stats.length === 0) return null;
  const isOdd = stats.length % 2 === 1;
  return (
    <section aria-label="Our numbers" className="grid w-full grid-cols-2 gap-px overflow-hidden rounded-[16px] border border-line bg-line">
      {stats.map((stat, index) => (
        <div
          key={index}
          className={`flex flex-col items-center justify-center gap-[4px] bg-white px-[10px] py-[18px] text-center ${isOdd && index === stats.length - 1 ? 'col-span-2' : ''}`}
        >
          <span className="text-[24px] font-bold leading-none tracking-[-0.6px] text-ink">{stat.value}</span>
          <span className="text-[12px] font-medium leading-[1.35] text-muted">{stat.label}</span>
        </div>
      ))}
    </section>
  );
}

/** Why choose us: the points in a grid of small white cards with a tinted icon, then the picture. */
export function ShowcaseWhyUs({ whyUs }: { whyUs: CompanyShowcase['whyUs'] }) {
  if (whyUs.items.length === 0 && !whyUs.imageUrl) return null;
  return (
    <section className="flex flex-col gap-[14px]">
      <SectionHeading eyebrow="Why us" title={whyUs.title || undefined} />
      {whyUs.items.length > 0 && (
        <ul className="grid grid-cols-2 gap-[8px]">
          {whyUs.items.map((item, index) => (
            <li key={index} className="flex items-center gap-[10px] rounded-[14px] border border-line bg-white p-[12px]">
              <span className="flex size-[38px] shrink-0 items-center justify-center rounded-full chip-soft text-ink">
                <HugeiconsIcon icon={SHOWCASE_ICON[item.icon]?.icon ?? SHOWCASE_ICON.verified.icon} size={20} strokeWidth={1.8} />
              </span>
              <span className="min-w-0 text-[13px] font-semibold leading-[1.35] text-ink">{item.label}</span>
            </li>
          ))}
        </ul>
      )}
      {whyUs.imageUrl && (
        // eslint-disable-next-line @next/next/no-img-element -- the picture comes from the admin's upload host
        <img src={whyUs.imageUrl} alt={whyUs.title || 'Why us'} className="aspect-[16/9] w-full rounded-[14px] bg-surface object-cover" />
      )}
    </section>
  );
}

const playButton = (
  <span className="absolute inset-0 flex items-center justify-center bg-ink/10">
    <span className="flex size-[52px] items-center justify-center rounded-full bg-white text-brand-red shadow-[0_6px_18px_rgba(32,41,57,0.25)] transition-transform group-hover:scale-110">
      <HugeiconsIcon icon={PlayIcon} size={24} strokeWidth={2} className="fill-current" />
    </span>
  </span>
);

/*
 * A video as a picture with a play button. A YouTube link (copied from the address bar or Share: watch, youtu.be,
 * shorts, with or without &t= / &list=) plays right here in the drawer once pressed; any other link (Facebook,
 * Drive...) opens in a new tab, since those sites do not allow playing inside another app.
 */
export function VideoCard({ url, label, className = 'aspect-[16/9]' }: { url: string; label: string; className?: string }) {
  const [isPlaying, setIsPlaying] = useState(false);
  const id = youtubeId(url);
  const thumbnail = videoThumbnail(url);

  if (id && isPlaying) {
    return (
      <iframe
        src={`https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}?autoplay=1&rel=0&playsinline=1`}
        title={label}
        allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
        allowFullScreen
        className={`w-full rounded-[14px] bg-ink ${className}`}
      />
    );
  }

  if (id) {
    return (
      <button type="button" onClick={() => setIsPlaying(true)} aria-label={`${label}: play the video`} className={`group relative block w-full cursor-pointer overflow-hidden rounded-[14px] bg-surface ${className}`}>
        {/* eslint-disable-next-line @next/next/no-img-element -- YouTube's own thumbnail */}
        <img src={thumbnail ?? ''} alt="" className="size-full object-cover transition-transform duration-300 group-hover:scale-[1.03]" />
        {playButton}
      </button>
    );
  }

  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`${label}: watch the video`}
      className={`group relative block w-full overflow-hidden rounded-[14px] bg-surface ${className}`}
    >
      <span className="block size-full chip-soft" aria-hidden />
      {playButton}
    </a>
  );
}

/** How it works: numbered steps joined by a line, then the walkthrough video. */
export function ShowcaseHowItWorks({ howItWorks }: { howItWorks: CompanyShowcase['howItWorks'] }) {
  if (howItWorks.steps.length === 0 && !howItWorks.videoUrl) return null;
  return (
    <section className="flex flex-col gap-[14px]">
      <SectionHeading eyebrow="How it works" title={howItWorks.title || undefined} />
      {howItWorks.steps.length > 0 && (
        <ol className="flex flex-col">
          {howItWorks.steps.map((step, index) => {
            const isLast = index === howItWorks.steps.length - 1;
            return (
              <li key={index} className="relative flex gap-[12px] pb-[16px] last:pb-0">
                {!isLast && <span className="absolute bottom-0 left-[17px] top-[38px] w-px bg-line" aria-hidden />}
                {/* White with a 1px brand gradient ring and the number inside (owner, 2026-12-08). */}
                <span className="gradient-frame flex size-[36px] shrink-0 items-center justify-center rounded-full border border-transparent bg-white text-[15px] font-bold text-ink">{index + 1}</span>
                <span className="flex min-w-0 flex-col gap-[2px] pt-[6px]">
                  <span className="text-[15px] font-semibold text-ink">{step.title}</span>
                  {step.text && <span className="text-[13px] leading-[1.5] text-muted">{step.text}</span>}
                </span>
              </li>
            );
          })}
        </ol>
      )}
      {howItWorks.videoUrl && <VideoCard url={howItWorks.videoUrl} label={howItWorks.title || 'How it works'} />}
    </section>
  );
}

/** One client story: their words, who they are, and their video if there is one. */
function StoryCard({ story }: { story: ShowcaseStory }) {
  return (
    <figure className="flex flex-col gap-[12px] rounded-[14px] border-l-[3px] border-primary bg-surface p-[14px]">
      {story.videoUrl && <VideoCard url={story.videoUrl} label={story.name} />}
      <HugeiconsIcon icon={QuoteDownIcon} size={22} strokeWidth={1.8} className="text-primary" />
      <blockquote className="whitespace-pre-wrap break-words text-[14px] italic leading-[1.6] text-ink">{story.quote}</blockquote>
      <figcaption className="flex items-center gap-[10px]">
        <SupportAvatar name={story.name} photo={story.photoUrl} sizeClass="size-[36px]" />
        <span className="flex min-w-0 flex-col">
          <span className="truncate text-[14px] font-semibold text-ink">{story.name}</span>
          {story.role && <span className="truncate text-[12px] font-medium text-muted">{story.role}</span>}
        </span>
      </figcaption>
    </figure>
  );
}

const arrowClass =
  'flex size-[32px] cursor-pointer items-center justify-center rounded-full border border-line bg-white text-ink transition-colors hover:bg-surface disabled:cursor-not-allowed disabled:opacity-40';

/** Client stories, one at a time with arrows and dots, so a long list never makes the drawer endless. */
export function ShowcaseStories({ stories }: { stories: CompanyShowcase['stories'] }) {
  const [index, setIndex] = useState(0);
  if (stories.items.length === 0) return null;
  const current = Math.min(index, stories.items.length - 1);
  const hasMany = stories.items.length > 1;

  return (
    <section className="flex flex-col gap-[14px]">
      <div className="flex items-end justify-between gap-[8px]">
        <SectionHeading eyebrow="What clients say" title={stories.title || undefined} />
        {hasMany && (
          <span className="flex shrink-0 gap-[6px]">
            <button type="button" aria-label="Previous story" disabled={current === 0} onClick={() => setIndex(current - 1)} className={arrowClass}>
              <HugeiconsIcon icon={ArrowLeft01Icon} size={16} strokeWidth={2} />
            </button>
            <button type="button" aria-label="Next story" disabled={current === stories.items.length - 1} onClick={() => setIndex(current + 1)} className={arrowClass}>
              <HugeiconsIcon icon={ArrowRight01Icon} size={16} strokeWidth={2} />
            </button>
          </span>
        )}
      </div>
      <StoryCard key={current} story={stories.items[current]} />
      {hasMany && (
        <span className="flex justify-center gap-[6px]" aria-hidden>
          {stories.items.map((_, dot) => (
            <span key={dot} className={`h-[6px] rounded-full transition-all ${dot === current ? 'w-[18px] bg-primary' : 'w-[6px] bg-line'}`} />
          ))}
        </span>
      )}
    </section>
  );
}

/** Get the app: a soft brand card with the official store badges (the stores' own artwork, as on the login panel). */
export function ShowcaseApp({ app }: { app: CompanyShowcase['app'] }) {
  if (!app.playStoreUrl && !app.appStoreUrl) return null;
  return (
    <section className="flex flex-col gap-[12px] rounded-[16px] chip-soft p-[16px]">
      <SectionHeading eyebrow="Download the app" title={app.title || undefined} />
      {app.text && <p className="text-[13px] leading-[1.5] text-ink/80">{app.text}</p>}
      <div className="flex flex-wrap items-center gap-[8px]">
        {app.playStoreUrl && <GooglePlayBadge />}
        {app.appStoreUrl && <AppStoreBadge />}
      </div>
    </section>
  );
}

/** A Bangladeshi mobile (01XXXXXXXXX, +8801…, 8801…) as WhatsApp's wa.me number (8801XXXXXXXXX), or null. */
function whatsappNumber(phone: string | null): string | null {
  const digits = (phone ?? '').replace(/\D/g, '');
  if (/^8801\d{9}$/.test(digits)) return digits;
  if (/^01\d{9}$/.test(digits)) return `88${digits}`;
  return null;
}

/** WhatsApp's address: the link an admin saved (Settings → Contact Us → WhatsApp number), or else a chat with the phone. */
export function whatsappHref(whatsapp: string | null | undefined, phone: string | null): string | null {
  const number = whatsappNumber(phone);
  return whatsapp?.trim() || (number ? `https://wa.me/${number}` : null);
}

/** WhatsApp beside the call button: white with a 1px brand gradient border (the utility draws 2px). */
export function WhatsAppButton({ href }: { href: string }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      style={{ borderWidth: 1 }}
      className="btn-outline-gradient flex h-[44px] min-w-0 flex-1 items-center justify-center gap-[8px] rounded-[10px] bg-white px-[12px] text-[14px] font-semibold text-ink"
    >
      <HugeiconsIcon icon={WhatsappIcon} size={18} className="shrink-0" />
      <span className="truncate">WhatsApp</span>
    </a>
  );
}

/** "Call us": the one call button of Company Info (under the name and in the hotline), in the brand gradient. */
export function CallButton({ phone, className = '' }: { phone: string; className?: string }) {
  return (
    <a
      href={`tel:${phone}`}
      className={`flex h-[44px] min-w-0 flex-1 items-center justify-center gap-[8px] rounded-[10px] bg-primary px-[12px] text-[14px] font-semibold text-white hover:bg-primary/90 ${className}`}
    >
      <HugeiconsIcon icon={Call02Icon} size={18} className="shrink-0" />
      <span className="truncate">Call us</span>
    </a>
  );
}

/** The hotline at the very end: one line and the same call + WhatsApp buttons as under the name (owner, 2026-12-08). */
export function ShowcaseHotline({ hotline, whatsapp, footer }: { hotline: CompanyShowcase['hotline']; whatsapp?: string | null; footer?: ReactNode }) {
  if (!hotline.phone) return null;
  const whatsappLink = whatsappHref(whatsapp, hotline.phone);
  return (
    <section className="flex flex-col gap-[12px] rounded-[16px] border border-line bg-white p-[16px] text-center">
      {/* The admin's own line, or a skeleton: the app never writes one of its own (owner's rule). */}
      {hotline.text ? (
        <p className="text-[15px] font-semibold leading-[1.45] text-ink">{hotline.text}</p>
      ) : (
        <Skeleton className="mx-auto h-[20px] w-[70%] rounded-[4px]" />
      )}
      {/* The same call and WhatsApp buttons as under the name, side by side (owner, 2026-12-08). */}
      <div className="flex w-full gap-[8px]">
        <CallButton phone={hotline.phone} />
        {whatsappLink && <WhatsAppButton href={whatsappLink} />}
      </div>
      {footer}
    </section>
  );
}
