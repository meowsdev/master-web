'use client';

import { useState } from 'react';
import { usePartnerShowcase, useSavePartnerShowcase } from '@/hooks/usePartnerShowcase';
import { youtubeId } from '@/lib/company-showcase';
import { useT } from '@/lib/i18n';
import { EMPTY_PARTNER_SHOWCASE, type PartnerShowcase, type PartnerWork, type PartnerWorkKind } from '@/services/partner-page.service';

const fieldClass =
  'h-[44px] w-full rounded-[10px] border border-line bg-white px-[12px] text-[15px] font-medium text-ink outline-none focus:border-primary';
const areaClass =
  'w-full rounded-[10px] border border-line bg-white p-[12px] text-[15px] font-medium leading-relaxed text-ink outline-none focus:border-primary';
const rowClass = 'flex flex-col gap-[8px] rounded-[12px] border border-line bg-white p-[12px]';

/*
 * "My public page": what a partner writes on `supeer.app/p/<username>` beside the facts the system already
 * knows (owner, 2027-01-01). It lives in Edit Profile beside "Services I offer" and "Where I work", and it
 * saves on its own button, as both of those do.
 *
 * **A video or a recording is a YouTube link, nothing else** (owner, 2027-01-01). The field says so and
 * refuses anything else in front of the partner, because the backend drops such a row on save -- a link
 * that looked accepted and then vanished is worse than one refused while it is being typed.
 */
export function PartnerShowcaseSection() {
  const t = useT();
  const { data: saved, isLoading } = usePartnerShowcase();
  const save = useSavePartnerShowcase();
  const [draft, setDraft] = useState<PartnerShowcase | null>(null);
  const page = draft ?? saved ?? EMPTY_PARTNER_SHOWCASE;
  const edit = (change: Partial<PartnerShowcase>) => setDraft({ ...page, ...change });

  const editWork = (index: number, change: Partial<PartnerWork>) =>
    edit({ works: page.works.map((work, at) => (at === index ? { ...work, ...change } : work)) });

  return (
    <section className="w-full border-t border-line pt-[24px]">
      <h4 className="text-[16px] font-semibold text-ink">{t('My public page')}</h4>
      <p className="mt-[4px] text-[13px] font-medium leading-relaxed text-muted">
        {t('What visitors read on the page your share link opens.')}
      </p>

      <textarea
        value={page.about}
        onChange={(event) => edit({ about: event.target.value })}
        rows={4}
        placeholder={t('Tell people about your work')}
        className={`mt-[12px] ${areaClass}`}
        aria-label={t('About')}
      />

      <YoutubeField
        label={t('My introduction video')}
        value={page.introVideoUrl ?? ''}
        onChange={(url) => edit({ introVideoUrl: url || null })}
      />

      <h5 className="mt-[24px] text-[13px] font-semibold uppercase tracking-[0.5px] text-muted">{t('Work and projects')}</h5>
      <div className="mt-[10px] flex flex-col gap-[10px]">
        {page.works.map((work, index) => (
          <div key={index} className={rowClass}>
            <div className="flex items-center gap-[8px]">
              <select
                value={work.kind}
                onChange={(event) => editWork(index, { kind: event.target.value as PartnerWorkKind })}
                className={`${fieldClass} w-[140px] cursor-pointer`}
                aria-label={t('Kind')}
              >
                <option value="VIDEO">{t('Video')}</option>
                <option value="AUDIO">{t('Recording')}</option>
                <option value="PROJECT">{t('Project')}</option>
              </select>
              <input
                value={work.title}
                onChange={(event) => editWork(index, { title: event.target.value })}
                placeholder={t('Title')}
                className={fieldClass}
              />
              <button
                type="button"
                onClick={() => edit({ works: page.works.filter((_, at) => at !== index) })}
                className="h-[44px] shrink-0 cursor-pointer rounded-[10px] border border-chip bg-white px-[12px] text-[14px] font-semibold text-ink"
              >
                {t('Remove')}
              </button>
            </div>
            <textarea
              value={work.text}
              onChange={(event) => editWork(index, { text: event.target.value })}
              rows={2}
              placeholder={t('One line about it')}
              className={areaClass}
            />
            {work.kind === 'PROJECT' ? (
              <input
                value={work.url ?? ''}
                onChange={(event) => editWork(index, { url: event.target.value || null })}
                placeholder={t('A link, if there is one')}
                className={fieldClass}
              />
            ) : (
              <YoutubeField
                label={t('YouTube link')}
                value={work.url ?? ''}
                onChange={(url) => editWork(index, { url: url || null })}
                compact
              />
            )}
          </div>
        ))}
      </div>
      <button
        type="button"
        onClick={() => edit({ works: [...page.works, { kind: 'VIDEO', title: '', text: '', url: null }] })}
        className="mt-[10px] w-fit cursor-pointer text-[14px] font-semibold text-primary hover:underline"
      >
        {t('Add work')}
      </button>

      <h5 className="mt-[24px] text-[13px] font-semibold uppercase tracking-[0.5px] text-muted">{t('Links')}</h5>
      <div className="mt-[10px] flex flex-col gap-[10px]">
        {page.links.map((link, index) => (
          <div key={index} className="flex items-center gap-[8px]">
            <input
              value={link.label}
              onChange={(event) =>
                edit({ links: page.links.map((row, at) => (at === index ? { ...row, label: event.target.value } : row)) })
              }
              placeholder={t('Name')}
              className={`${fieldClass} w-[160px]`}
            />
            <input
              value={link.url}
              onChange={(event) =>
                edit({ links: page.links.map((row, at) => (at === index ? { ...row, url: event.target.value } : row)) })
              }
              placeholder="https://"
              className={fieldClass}
            />
            <button
              type="button"
              onClick={() => edit({ links: page.links.filter((_, at) => at !== index) })}
              className="h-[44px] shrink-0 cursor-pointer rounded-[10px] border border-chip bg-white px-[12px] text-[14px] font-semibold text-ink"
            >
              {t('Remove')}
            </button>
          </div>
        ))}
      </div>
      <button
        type="button"
        onClick={() => edit({ links: [...page.links, { label: '', url: '' }] })}
        className="mt-[10px] w-fit cursor-pointer text-[14px] font-semibold text-primary hover:underline"
      >
        {t('Add link')}
      </button>

      <div className="mt-[16px] flex justify-end">
        <button
          type="button"
          disabled={isLoading || save.isPending}
          onClick={() => save.mutate(page, { onSuccess: () => setDraft(null) })}
          className="h-[38px] cursor-pointer rounded-[8px] bg-primary px-[16px] text-[14px] font-semibold text-white hover:bg-primary/90 disabled:cursor-not-allowed disabled:bg-primary-disabled"
        >
          {save.isPending ? t('Saving...') : t('Save my page')}
        </button>
      </div>
    </section>
  );
}

/**
 * A field that takes a YouTube link and says so the moment it is not one, because the backend will not save
 * anything else: the page has to be able to draw a preview for every video on it.
 */
function YoutubeField({
  label,
  value,
  onChange,
  compact = false,
}: {
  label: string;
  value: string;
  onChange: (url: string) => void;
  compact?: boolean;
}) {
  const t = useT();
  const isWrong = value.trim().length > 0 && !youtubeId(value);

  return (
    <div className={compact ? '' : 'mt-[12px]'}>
      {!compact && <label className="text-[13px] font-semibold text-ink">{label}</label>}
      <input
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder="https://youtu.be/..."
        aria-label={label}
        className={`${compact ? '' : 'mt-[6px] '}${fieldClass}${isWrong ? ' border-danger' : ''}`}
      />
      {isWrong && (
        <p className="mt-[4px] text-[13px] font-medium text-danger">{t('Only a YouTube link works here.')}</p>
      )}
    </div>
  );
}
