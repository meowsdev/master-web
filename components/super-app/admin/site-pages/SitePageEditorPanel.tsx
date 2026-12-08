'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { HugeiconsIcon } from '@hugeicons/react';
import { Copy01Icon, Delete02Icon, PlusSignIcon } from '@hugeicons/core-free-icons';
import { SITE_PAGE_PATH, sitePageUrl } from '@/lib/site-page-links';
import { SidePanelShell } from '@/components/modals/SidePanelShell';
import { fieldControlClass } from '@/components/modals/place-order/OrderField';
import { LoadingState } from '@/components/ui/BrandLoader';
import { SitePage, SitePageContact, SitePageKey, SitePageSection, sitePagesService } from '@/services/site-pages.service';
import { ChipRow } from '../../ChipRow';
import { sitePageInfo } from './site-page-list';
import { CompanyContactEditor } from '../settings/CompanySectionPanel';
import { SitePageView } from './SitePageView';

type Mode = 'EDIT' | 'PREVIEW';
const MODES = [
  { id: 'EDIT', label: 'এডিট' },
  { id: 'PREVIEW', label: 'প্রিভিউ' },
] as const;

const EMPTY_CONTACT: SitePageContact = { address: '', phone: '', email: '', hours: '' };

export const sitePageQueryKey = (key: SitePageKey) => ['admin-site-page', key];

const apiError = (error: unknown, fallback: string) => {
  const message = (error as { response?: { data?: { message?: string | string[] } } })?.response?.data?.message;
  return (Array.isArray(message) ? message[0] : message) || fallback;
};

const formatDate = (iso: string) => new Date(iso).toLocaleString('bn-BD-u-nu-latn', { day: 'numeric', month: 'long', year: 'numeric', hour: 'numeric', minute: '2-digit' });

/*
 * Admin, Settings → one of the website's information pages (About Us, Contact Us, Terms, Privacy, Refund, Delivery;
 * owner, 2026-12-07). Write the title, an opening paragraph and any number of parts (heading + text), see it as
 * visitors will, and save. Contact Us also has its address, phone, email and support hours. Where the pages show on
 * the website is decided later.
 */
/*
 * The page's own public address (owner, 2026-12-08): what to paste into SSLCommerz, Google Play / App Store, bKash or
 * Nagad's forms. Copy, or open it in a new tab.
 */
function PublicLink({ pageKey }: { pageKey: SitePageKey }) {
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(sitePageUrl(pageKey));
      toast.success('লিংক কপি হয়েছে');
    } catch {
      toast.error('কপি করা যায়নি');
    }
  };
  return (
    <div className="mt-[8px] flex items-center gap-[8px] rounded-[10px] border border-line bg-white px-[12px] py-[8px]">
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="text-[11px] font-medium text-muted">পাবলিক লিংক (থার্ড পার্টির ফর্মে দিন)</span>
        <a href={SITE_PAGE_PATH[pageKey]} target="_blank" rel="noreferrer" className="truncate text-[13px] font-semibold text-primary hover:underline">
          {sitePageUrl(pageKey)}
        </a>
      </span>
      <button type="button" onClick={() => void copy()} title="লিংক কপি করুন" aria-label="লিংক কপি করুন" className="flex size-[32px] shrink-0 cursor-pointer items-center justify-center rounded-full text-ink hover:bg-surface">
        <HugeiconsIcon icon={Copy01Icon} size={18} />
      </button>
    </div>
  );
}

export function SitePageEditorPanel({ pageKey, onClose }: { pageKey: SitePageKey; onClose: () => void }) {
  const info = sitePageInfo(pageKey);
  const { data: page, isLoading, isError } = useQuery({ queryKey: sitePageQueryKey(pageKey), queryFn: () => sitePagesService.get(pageKey) });

  return (
    <SidePanelShell title={info?.name ?? 'পেজ'} onClose={onClose}>
      {isLoading && <LoadingState />}
      {isError && <p className="text-[14px] font-medium text-[#d64545]">পেজটা আনা যায়নি।</p>}
      {/* Keyed by the last save, so the form starts again from what was saved. */}
      {!isLoading && !isError && <Editor key={page?.updatedAt ?? 'new'} pageKey={pageKey} page={page ?? null} />}
      {/* One contact row in Settings (owner, 2026-12-07): the Support drawer's hotline and social media live here too. */}
      {pageKey === 'CONTACT' && <CompanyContactEditor />}
    </SidePanelShell>
  );
}

function Editor({ pageKey, page }: { pageKey: SitePageKey; page: SitePage | null }) {
  const info = sitePageInfo(pageKey);
  const isContact = pageKey === 'CONTACT';
  const queryClient = useQueryClient();
  const [mode, setMode] = useState<Mode>('EDIT');
  const [title, setTitle] = useState(page?.title ?? info?.defaultTitle ?? '');
  const [intro, setIntro] = useState(page?.intro ?? '');
  const [sections, setSections] = useState<SitePageSection[]>(page?.sections.length ? page.sections : [{ heading: '', body: '' }]);
  const [contact, setContact] = useState<SitePageContact>(page?.contact ?? EMPTY_CONTACT);

  const cleanedSections = sections.map((section) => ({ heading: section.heading.trim(), body: section.body.trim() })).filter((section) => section.heading || section.body);
  const draft = { title: title.trim(), intro: intro.trim(), sections: cleanedSections, ...(isContact ? { contact } : {}) };
  const saved = page ? { title: page.title, intro: page.intro, sections: page.sections, ...(isContact ? { contact: page.contact ?? EMPTY_CONTACT } : {}) } : null;
  const isChanged = JSON.stringify(draft) !== JSON.stringify(saved);
  const canSave = isChanged && draft.title.length > 0;

  const save = useMutation({
    mutationFn: () => sitePagesService.save(pageKey, draft),
    onSuccess: (result) => {
      queryClient.setQueryData(sitePageQueryKey(pageKey), result);
      void queryClient.invalidateQueries({ queryKey: ['admin-site-pages'] });
      // Support's "আমাদের সম্পর্কে" reads the About Us page.
      void queryClient.invalidateQueries({ queryKey: ['site-page', pageKey] });
      toast.success(`${info?.name ?? 'পেজ'} সেভ হয়েছে`);
    },
    onError: (error) => toast.error(apiError(error, 'সেভ হয়নি')),
  });

  const setSection = (index: number, change: Partial<SitePageSection>) => setSections((list) => list.map((section, i) => (i === index ? { ...section, ...change } : section)));
  const boxClass = 'rounded-[10px] border border-line bg-white px-[12px] py-[8px]';
  const textareaClass = `${fieldControlClass} w-full resize-y rounded-[8px] border border-line px-[10px] py-[8px] text-[13px] leading-relaxed`;

  return (
    <div className="pb-[24px]">
      <p className="rounded-[12px] bg-surface p-[12px] text-[12px] font-medium leading-relaxed text-muted">
        {page?.updatedAt ? (
          <>
            শেষ সেভ: <span className="font-semibold text-ink">{formatDate(page.updatedAt)}</span>। সাপোর্টের Company Info আর ওয়েবসাইটের নিচের লিংকে সবাই দেখতে পায়।
          </>
        ) : (
          'এই পেজটা এখনো লেখা হয়নি। লিখে সেভ করুন; সেভ করলেই সাপোর্টের Company Info আর নিচের লিংকে দেখা যাবে।'
        )}
      </p>
      <PublicLink pageKey={pageKey} />
      <ChipRow chips={MODES} activeId={mode} onSelect={setMode} label="Page editor" rowClassName="px-0 py-[12px]" />

      {mode === 'EDIT' && (
        <>
          <label className="mb-[4px] block text-[12px] font-semibold text-muted">শিরোনাম</label>
          <div className={boxClass}>
            <input value={title} onChange={(event) => setTitle(event.target.value)} maxLength={200} placeholder={info?.defaultTitle ?? 'শিরোনাম'} className={`${fieldControlClass} font-semibold`} />
          </div>

          <label className="mb-[4px] mt-[12px] block text-[12px] font-semibold text-muted">শুরুর লেখা</label>
          <textarea
            value={intro}
            onChange={(event) => setIntro(event.target.value)}
            maxLength={10000}
            rows={Math.min(12, Math.max(4, intro.split('\n').length + 1))}
            placeholder={info?.introHint}
            className={textareaClass}
          />

          {isContact && (
            <div className="mt-[12px] flex flex-col gap-[8px] rounded-[12px] border border-line bg-white p-[12px]">
              <p className="text-[13px] font-semibold text-ink">যোগাযোগের তথ্য</p>
              <ContactField label="অফিসের ঠিকানা (ট্রেড লাইসেন্সের মতো হুবহু)" value={contact.address} maxLength={500} onChange={(address) => setContact((value) => ({ ...value, address }))} placeholder="House, Road, Area, Thana, District" />
              <ContactField label="ফোন" value={contact.phone} maxLength={50} onChange={(phone) => setContact((value) => ({ ...value, phone }))} placeholder="+8801XXXXXXXXX" />
              <ContactField label="ইমেইল" value={contact.email} maxLength={200} onChange={(email) => setContact((value) => ({ ...value, email }))} placeholder="support@yourdomain.com" />
              <ContactField label="সাপোর্টের সময়" value={contact.hours} maxLength={300} onChange={(hours) => setContact((value) => ({ ...value, hours }))} placeholder="Saturday to Thursday, 10:00 AM – 8:00 PM" />
            </div>
          )}

          <p className="mb-[4px] mt-[16px] text-[12px] font-semibold text-muted">অংশগুলো</p>
          {sections.map((section, index) => (
            <div key={index} className="mb-[12px] rounded-[12px] border border-line bg-white p-[12px]">
              <div className="flex items-center gap-[8px]">
                <input value={section.heading} onChange={(event) => setSection(index, { heading: event.target.value })} maxLength={200} placeholder="অংশের শিরোনাম (যেমন Information We Collect)" className={`${fieldControlClass} font-semibold`} />
                <button type="button" onClick={() => setSections((list) => list.filter((_, i) => i !== index))} aria-label="অংশ মুছুন" title="অংশ মুছুন" className="shrink-0 cursor-pointer text-muted hover:text-[#d64545]">
                  <HugeiconsIcon icon={Delete02Icon} size={18} />
                </button>
              </div>
              <textarea
                value={section.body}
                onChange={(event) => setSection(index, { body: event.target.value })}
                maxLength={10000}
                rows={Math.min(12, Math.max(3, section.body.split('\n').length + 1))}
                placeholder="এই অংশের লেখা। নতুন লাইন যেমন লিখবেন তেমনই দেখাবে।"
                className={`${textareaClass} mt-[8px]`}
              />
            </div>
          ))}
          <button type="button" onClick={() => setSections((list) => [...list, { heading: '', body: '' }])} className="flex cursor-pointer items-center gap-[6px] text-[14px] font-semibold text-primary">
            <HugeiconsIcon icon={PlusSignIcon} size={16} strokeWidth={2.5} />
            নতুন অংশ যোগ করুন
          </button>
        </>
      )}

      {mode === 'PREVIEW' && <SitePageView page={draft} />}

      <div className="mt-[20px] rounded-[12px] border border-line bg-surface p-[12px]">
        <button
          type="button"
          disabled={!canSave || save.isPending}
          onClick={() => save.mutate()}
          className="h-[40px] w-full cursor-pointer rounded-[10px] bg-primary text-[14px] font-semibold text-white hover:bg-primary/90 disabled:cursor-not-allowed disabled:bg-primary-disabled"
        >
          {save.isPending ? 'সেভ হচ্ছে...' : 'সেভ করুন'}
        </button>
        {!isChanged && <p className="mt-[6px] text-center text-[12px] font-medium text-muted">কিছু বদলালে তবেই সেভ করা যাবে।</p>}
        {isChanged && !draft.title && <p className="mt-[6px] text-center text-[12px] font-medium text-muted">শিরোনাম লিখুন।</p>}
      </div>
    </div>
  );
}

function ContactField({ label, value, maxLength, placeholder, onChange }: { label: string; value: string; maxLength: number; placeholder: string; onChange: (value: string) => void }) {
  return (
    <label className="block">
      <span className="mb-[4px] block text-[12px] font-semibold text-muted">{label}</span>
      <span className="block rounded-[10px] border border-line bg-white px-[12px] py-[8px]">
        <input value={value} onChange={(event) => onChange(event.target.value)} maxLength={maxLength} placeholder={placeholder} className={fieldControlClass} />
      </span>
    </label>
  );
}
