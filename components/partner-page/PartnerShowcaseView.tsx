'use client';

import { HugeiconsIcon } from '@hugeicons/react';
import { LinkSquare02Icon } from '@hugeicons/core-free-icons';
import { VideoCard } from '@/components/super-app/support/CompanyShowcaseView';
import { useT } from '@/lib/i18n';
import type { PartnerShowcase, PartnerWork } from '@/services/partner-page.service';

/*
 * The middle of a partner's public page: everything the partner says about themselves, under the facts the
 * system knows (owner, 2027-01-01) -- their story, the video of them talking, the work they have done, and
 * where else their work lives.
 *
 * **Every video and every recording is a YouTube link** (owner, 2027-01-01), so each one is drawn by the
 * `VideoCard` the company profile already uses: YouTube's own thumbnail, a play button, and the film playing
 * in place. Nothing is uploaded to us, and only one plays at a time.
 *
 * A part the partner has not filled is left out completely -- an empty heading is worse than no heading.
 */
export function PartnerShowcaseView({ showcase, name }: { showcase: PartnerShowcase; name: string }) {
  const t = useT();
  const videos = showcase.works.filter((work) => work.kind !== 'PROJECT');
  const projects = showcase.works.filter((work) => work.kind === 'PROJECT');

  return (
    <>
      {showcase.about && (
        <Part title={t('About')}>
          {/* Their own paragraphs kept as they typed them; no HTML is ever read out of this. */}
          <p className="whitespace-pre-line text-[13px] font-normal leading-relaxed text-muted">{showcase.about}</p>
        </Part>
      )}

      {showcase.introVideoUrl && (
        <Part title={t('Introduction')}>
          <VideoCard url={showcase.introVideoUrl} label={`${name}: ${t('Introduction')}`} />
        </Part>
      )}

      {videos.length > 0 && (
        <Part title={t('Work')}>
          <ul className="grid gap-[12px] sm:grid-cols-2">
            {videos.map((work, index) => (
              <WorkVideo key={`${work.url}-${index}`} work={work} />
            ))}
          </ul>
        </Part>
      )}

      {projects.length > 0 && (
        <Part title={t('Projects')}>
          <ul className="flex flex-col gap-[8px]">
            {projects.map((work, index) => (
              <ProjectRow key={`${work.title}-${index}`} work={work} />
            ))}
          </ul>
        </Part>
      )}

      {showcase.links.length > 0 && (
        <Part title={t('Links')}>
          <ul className="flex flex-wrap gap-[8px]">
            {showcase.links.map((link) => (
              <li key={link.url}>
                <a
                  href={link.url}
                  target="_blank"
                  rel="noopener noreferrer nofollow"
                  className="flex items-center gap-[6px] rounded-full border border-chip bg-white px-[12px] py-[6px] text-[13px] font-medium text-ink"
                >
                  <HugeiconsIcon icon={LinkSquare02Icon} size={14} className="text-muted" />
                  {link.label || hostOf(link.url)}
                </a>
              </li>
            ))}
          </ul>
        </Part>
      )}
    </>
  );
}

/** One part of the page: its heading, then what is in it. 24px above, as every group on a page has. */
function Part({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mx-auto mt-[24px] w-full max-w-[560px]">
      <h2 className="text-[13px] font-semibold uppercase tracking-[0.5px] text-muted">{title}</h2>
      <div className="mt-[10px]">{children}</div>
    </section>
  );
}

function WorkVideo({ work }: { work: PartnerWork }) {
  const title = work.title || '';
  return (
    <li className="flex flex-col gap-[8px]">
      <VideoCard url={work.url!} label={title} />
      {title && <p className="text-[15px] font-semibold leading-snug tracking-[-0.2px] text-ink">{title}</p>}
      {work.text && <p className="text-[13px] font-normal leading-relaxed text-muted">{work.text}</p>}
    </li>
  );
}

function ProjectRow({ work }: { work: PartnerWork }) {
  return (
    <li className="rounded-[12px] border border-line bg-white p-[12px]">
      {work.title && <p className="text-[15px] font-semibold leading-snug tracking-[-0.2px] text-ink">{work.title}</p>}
      {work.text && <p className="mt-[4px] text-[13px] font-normal leading-relaxed text-muted">{work.text}</p>}
      {work.url && (
        <a
          href={work.url}
          target="_blank"
          rel="noopener noreferrer nofollow"
          className="mt-[6px] inline-flex items-center gap-[6px] text-[13px] font-medium text-primary"
        >
          <HugeiconsIcon icon={LinkSquare02Icon} size={14} />
          {hostOf(work.url)}
        </a>
      )}
    </li>
  );
}

/** A link with no label of its own wears the site it points at, which is what a person reads anyway. */
function hostOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
}
