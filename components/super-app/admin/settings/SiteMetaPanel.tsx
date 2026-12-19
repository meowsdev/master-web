'use client';

import { useState } from 'react';
import { translate, useT } from '@/lib/i18n';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { SidePanelShell } from '@/components/modals/SidePanelShell';
import { LoadingState } from '@/components/ui/BrandLoader';
import { apiErrorMessage } from '@/lib/api-error';
import { SITE_META_KEY, SiteMeta, siteMetaService } from '@/services/site-meta.service';
import { PicturePicker } from '../PicturePicker';

const MAX_TITLE = 160;
const MAX_DESCRIPTION = 300;
const labelClass = 'text-[13px] font-semibold uppercase tracking-[0.5px] text-muted';
const hintClass = 'text-[13px] font-normal leading-relaxed text-muted';
const inputClass = 'h-[40px] w-full rounded-[10px] border border-line px-[12px] text-[14px] font-medium text-ink outline-none placeholder:text-faint focus:border-chip';

/*
 * Settings > "Link share card" (owner, 2026-12-19): what Facebook, WhatsApp, Messenger and the rest show when
 * somebody shares the website's address, plus the browser tab's icon.
 *
 * These never show inside the app. They are written into the page's HTML on the server, because a link scraper
 * reads the HTML and never runs the page. Each field left empty keeps the built-in wording and picture, so the
 * site looks exactly as it does today until an admin fills one in.
 */
export function SiteMetaPanel({ onClose }: { onClose: () => void }) {
  const t = useT();
  const queryClient = useQueryClient();
  const { data, isLoading, isError } = useQuery({ queryKey: SITE_META_KEY, queryFn: siteMetaService.get });

  return (
    <SidePanelShell title={t('Link share card')} onClose={onClose}>
      <div className="pb-[24px]">
        {isLoading && <LoadingState />}
        {isError && <p className="text-[14px] font-medium text-[#d64545]">{t('These settings could not be fetched.')}</p>}
        {data && <Editor key={data.updatedAt ?? 'new'} saved={data} onSaved={() => void queryClient.invalidateQueries({ queryKey: SITE_META_KEY })} />}
      </div>
    </SidePanelShell>
  );
}

function Editor({ saved, onSaved }: { saved: SiteMeta; onSaved: () => void }) {
  const t = useT();
  const [shareTitle, setShareTitle] = useState(saved.shareTitle ?? '');
  const [shareDescription, setShareDescription] = useState(saved.shareDescription ?? '');
  const [shareImageUrl, setShareImageUrl] = useState(saved.shareImageUrl ?? '');
  const [faviconUrl, setFaviconUrl] = useState(saved.faviconUrl ?? '');

  const save = useMutation({
    mutationFn: () => siteMetaService.save({ shareTitle, shareDescription, shareImageUrl, faviconUrl }),
    onSuccess: () => {
      toast.success(translate('Saved'));
      onSaved();
    },
    onError: (error: unknown) => toast.error(apiErrorMessage(error, translate('Could not save'))),
  });

  return (
    <div>
      <p className={hintClass}>{t('What a shared link shows. Each one left empty keeps the built-in.')}</p>

      {/* The card as the person sharing it will see it: picture on top, title, then the line under it. */}
      <section className="mt-[24px]">
        <p className={labelClass}>{t('The card')}</p>
        <div className="mt-[10px] overflow-hidden rounded-[16px] border border-line bg-white">
          <PicturePicker value={shareImageUrl} onChange={setShareImageUrl} shape="wide" />
          <div className="border-t border-line p-[14px]">
            <p className="text-[15px] font-semibold leading-snug tracking-[-0.2px] text-ink">{shareTitle || t('The title goes here')}</p>
            <p className={`mt-[4px] ${hintClass}`}>{shareDescription || t('And the line under it goes here.')}</p>
          </div>
        </div>
        <p className={`mt-[8px] ${hintClass}`}>{t('Upload it 1200 × 630 pixels. Anything else is cut to that shape.')}</p>
      </section>

      <section className="mt-[24px]">
        <p className={labelClass}>{t('Title')}</p>
        <input value={shareTitle} onChange={(event) => setShareTitle(event.target.value.slice(0, MAX_TITLE))} placeholder={t('SupeerApp | Fast, Trusted & Chat-Simple Services.')} className={`${inputClass} mt-[10px]`} />
        <p className={`text-right ${hintClass}`}>
          {shareTitle.length}/{MAX_TITLE}
        </p>
      </section>

      <section className="mt-[14px]">
        <p className={labelClass}>{t('The line under it')}</p>
        <textarea
          value={shareDescription}
          onChange={(event) => setShareDescription(event.target.value.slice(0, MAX_DESCRIPTION))}
          rows={3}
          placeholder={t('Super app - On-demand services and instant consultation')}
          className={`${inputClass} mt-[10px] h-auto resize-y py-[10px] leading-relaxed`}
        />
        <p className={`text-right ${hintClass}`}>
          {shareDescription.length}/{MAX_DESCRIPTION}
        </p>
      </section>

      <section className="mt-[14px]">
        <p className={labelClass}>{t('Browser tab icon')}</p>
        <div className="mt-[10px]">
          <PicturePicker value={faviconUrl} onChange={setFaviconUrl} shape="square" />
        </div>
        <p className={`mt-[6px] ${hintClass}`}>{t('A square picture, 512 × 512 or smaller.')}</p>
      </section>

      <div className="mt-[24px] max-w-[400px]">
        <button
          type="button"
          disabled={save.isPending}
          onClick={() => save.mutate()}
          className="h-[40px] cursor-pointer rounded-[10px] bg-primary px-[20px] text-[14px] font-semibold text-white disabled:bg-primary-disabled"
        >
          {save.isPending ? t('Saving...') : t('Save')}
        </button>
        <p className={`mt-[10px] ${hintClass}`}>
          {t('It shows on new shares within five minutes. A link already shared keeps its old card until Facebook reads the page again — paste it into their Sharing Debugger and press Scrape Again.')}
        </p>
      </div>
    </div>
  );
}
