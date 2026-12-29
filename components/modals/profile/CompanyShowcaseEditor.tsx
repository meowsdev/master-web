'use client';

import { ReactNode, useRef, useState } from 'react';
import { translate, useT } from '@/lib/i18n';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { HugeiconsIcon } from '@hugeicons/react';
import { Add01Icon, ArrowDown01Icon, ArrowUp01Icon, Delete02Icon, ImageAdd01Icon } from '@hugeicons/core-free-icons';
import { adminService } from '@/services/admin.service';
import { COMPANY_PROFILE_QUERY_KEY, CompanyProfile, companyProfileService } from '@/services/company-profile.service';
import { CompanyShowcase, SHOWCASE_ICON, SHOWCASE_ICONS, SHOWCASE_LIMITS, SHOWCASE_TEXT_LIMITS, SOCIAL_NETWORKS, SUPPORT_LIMITS, ShowcaseIcon, showcaseOf } from '@/lib/company-showcase';
import { SOCIAL_ICON, SOCIAL_LABEL } from '@/components/super-app/support/CompanySocialLinks';

// Before the shrink (lib/image-compress): a camera photo of up to 20MB is made small before upload.
const MAX_IMAGE_BYTES = 20 * 1024 * 1024;

const errorMessage = (err: unknown, fallback: string) => {
  const apiMessage = (err as { response?: { data?: { message?: string | string[] } } })?.response?.data?.message;
  return (Array.isArray(apiMessage) ? apiMessage[0] : apiMessage) || fallback;
};

const inputClass =
  'h-[40px] w-full rounded-[8px] border border-chip bg-white px-[10px] text-[14px] font-medium text-ink outline-none transition-colors placeholder:text-muted/70 focus:border-primary';
const textareaClass =
  'w-full resize-none rounded-[8px] border border-chip bg-white px-[10px] py-[8px] text-[14px] font-medium text-ink outline-none transition-colors placeholder:text-muted/70 focus:border-primary';
const smallButtonClass =
  'flex h-[36px] cursor-pointer items-center justify-center gap-[6px] rounded-[10px] border border-chip bg-white px-[12px] text-[13px] font-semibold text-ink transition-colors hover:bg-surface disabled:cursor-not-allowed disabled:opacity-50';
const iconButtonClass = 'flex size-[28px] shrink-0 cursor-pointer items-center justify-center rounded-full transition-colors disabled:cursor-not-allowed disabled:opacity-30';

/*
 * The "92 / 120" under a field. The backend cuts a longer line while saving, so a field that fills up silently used
 * to lose the end of a sentence (owner, 2026-12-29: a Why-us line was saved cut mid-word). It stays out of the way
 * until the field is nearly full, then says how much is left, and turns red on the last character.
 */
function CharCount({ value, limit }: { value: string; limit: number }) {
  const used = value.length;
  if (used < limit * 0.7) return null;
  return <span className={`text-[11px] font-medium ${used >= limit ? 'text-danger' : 'text-muted'}`}>{used} / {limit}</span>;
}

/**
 * One field of the editor: its name above, the field, and under it the hint and (for a typed line, when `limit` and
 * `value` are given) how many characters are left.
 */
function Label({ text, hint, value, limit, children }: { text: string; hint?: string; value?: string; limit?: number; children: ReactNode }) {
  const t = useT();
  const count = limit !== undefined && value !== undefined ? <CharCount value={value} limit={limit} /> : null;
  return (
    <label className="flex w-full flex-col gap-[4px]">
      <span className="text-[12px] font-semibold text-muted">{t(text)}</span>
      {children}
      {(hint || count) && (
        <span className="flex items-start justify-between gap-[8px]">
          <span className="text-[11px] font-medium text-muted/80">{hint ? t(hint) : ''}</span>
          {count}
        </span>
      )}
    </label>
  );
}

/** One collapsible block of the editor (closed by default, so the long form stays easy to scan). */
function EditorSection({ number, title, hint, children }: { number: number; title: string; hint: string; children: ReactNode }) {
  const t = useT();
  return (
    <details className="group rounded-[14px] border border-line bg-white open:shadow-[0_2px_10px_rgba(32,41,57,0.05)]">
      <summary className="flex cursor-pointer list-none items-center gap-[10px] p-[14px] [&::-webkit-details-marker]:hidden">
        <span className="flex size-[26px] shrink-0 items-center justify-center rounded-full bg-primary text-[12px] font-bold text-white">{number}</span>
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="text-[14px] font-semibold text-ink">{t(title)}</span>
          <span className="truncate text-[12px] font-medium text-muted">{t(hint)}</span>
        </span>
        <HugeiconsIcon icon={ArrowDown01Icon} size={18} className="shrink-0 text-muted transition-transform group-open:rotate-180" />
      </summary>
      <div className="flex flex-col gap-[14px] border-t border-line p-[14px]">{children}</div>
    </details>
  );
}

/** A list row's frame: its number, the fields, and move up / move down / remove. */
function RowFrame({ index, count, onMove, onRemove, children }: { index: number; count: number; onMove: (to: number) => void; onRemove: () => void; children: ReactNode }) {
  const t = useT();
  return (
    <div className="flex gap-[8px] rounded-[12px] bg-surface p-[10px]">
      <div className="flex shrink-0 flex-col items-center gap-[2px]">
        <span className="text-[12px] font-bold text-muted">{index + 1}</span>
        <button type="button" aria-label={t('Move up')} disabled={index === 0} onClick={() => onMove(index - 1)} className={`${iconButtonClass} text-ink hover:bg-white`}>
          <HugeiconsIcon icon={ArrowUp01Icon} size={16} />
        </button>
        <button type="button" aria-label={t('Move down')} disabled={index === count - 1} onClick={() => onMove(index + 1)} className={`${iconButtonClass} text-ink hover:bg-white`}>
          <HugeiconsIcon icon={ArrowDown01Icon} size={16} />
        </button>
        <button type="button" aria-label={t('Delete')} onClick={onRemove} className={`${iconButtonClass} text-[#d64545] hover:bg-[#fdecec]`}>
          <HugeiconsIcon icon={Delete02Icon} size={15} />
        </button>
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-[8px]">{children}</div>
    </div>
  );
}

function AddRowButton({ label, count, limit, onAdd }: { label: string; count: number; limit: number; onAdd: () => void }) {
  return (
    <button type="button" disabled={count >= limit} onClick={onAdd} className={`${smallButtonClass} self-start`}>
      <HugeiconsIcon icon={Add01Icon} size={16} strokeWidth={2} />
      {label} ({count}/{limit})
    </button>
  );
}

/** A picture: shown when there is one, uploaded on pick (the same upload as service pictures), removable. */
function ImageField({ label, value, onChange, aspectClass = 'aspect-[16/9]' }: { label: string; value: string | null; onChange: (url: string | null) => void; aspectClass?: string }) {
  const t = useT();
  const [isUploading, setIsUploading] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  const pick = async (file: File) => {
    if (file.size > MAX_IMAGE_BYTES) {
      toast.error(translate('The photo cannot be more than 20MB'));
      return;
    }
    setIsUploading(true);
    try {
      onChange(await adminService.uploadServicePicture(file));
    } catch (err) {
      toast.error(errorMessage(err, translate('The photo was not uploaded')));
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="flex flex-col gap-[4px]">
      <span className="text-[12px] font-semibold text-muted">{label}</span>
      {value ? (
        <div className="flex items-end gap-[8px]">
          {/* eslint-disable-next-line @next/next/no-img-element -- uploads come from the admin's upload host */}
          <img src={value} alt="" className={`w-[160px] rounded-[10px] bg-surface object-cover ${aspectClass}`} />
          <button type="button" onClick={() => input.current?.click()} disabled={isUploading} className={smallButtonClass}>
            {isUploading ? t('Uploading...') : t('Change')}
          </button>
          <button type="button" onClick={() => onChange(null)} className={`${smallButtonClass} text-[#d64545]`}>
            {t('Remove')}
          </button>
        </div>
      ) : (
        <button type="button" onClick={() => input.current?.click()} disabled={isUploading} className={`${smallButtonClass} self-start`}>
          <HugeiconsIcon icon={ImageAdd01Icon} size={16} />
          {isUploading ? t('Uploading...') : t('Add a photo')}
        </button>
      )}
      <input
        ref={input}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        hidden
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = '';
          if (file) void pick(file);
        }}
      />
    </div>
  );
}

function IconPicker({ value, onChange }: { value: ShowcaseIcon; onChange: (icon: ShowcaseIcon) => void }) {
  const t = useT();
  return (
    <div className="flex flex-wrap gap-[6px]" role="radiogroup" aria-label={t('Icon')}>
      {SHOWCASE_ICONS.map((key) => (
        <button
          key={key}
          type="button"
          role="radio"
          aria-checked={value === key}
          aria-label={SHOWCASE_ICON[key].label}
          title={SHOWCASE_ICON[key].label}
          onClick={() => onChange(key)}
          className={`flex size-[34px] cursor-pointer items-center justify-center rounded-full border transition-colors ${
            value === key ? 'border-transparent chip-soft text-ink' : 'border-line bg-white text-muted hover:text-ink'
          }`}
        >
          <HugeiconsIcon icon={SHOWCASE_ICON[key].icon} size={18} strokeWidth={1.8} />
        </button>
      ))}
    </div>
  );
}

const move = <T,>(list: T[], from: number, to: number) => {
  const next = [...list];
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item);
  return next;
};

/** The parts of the Support drawer an admin edits, in the order members see them. */
export const SHOWCASE_PARTS = ['support', 'stats', 'whyUs', 'howItWorks', 'stories', 'app', 'hotline', 'social'] as const;
export type ShowcasePart = (typeof SHOWCASE_PARTS)[number];

/*
 * WhatsApp is typed as a phone number (owner, 2026-12-08) and kept as the wa.me link under social.whatsapp, so no new
 * field is needed: 01XXXXXXXXX / +8801XXXXXXXXX become https://wa.me/8801XXXXXXXXX; anything else is kept as typed.
 */
const whatsappLink = (typed: string): string | null => {
  const digits = typed.replace(/\D/g, '');
  if (/^8801\d{9}$/.test(digits)) return `https://wa.me/${digits}`;
  if (/^01\d{9}$/.test(digits)) return `https://wa.me/88${digits}`;
  return typed.trim() ? typed : null;
};
const whatsappShown = (saved: string | null) => {
  const match = saved?.match(/wa\.me\/(?:88)?(01\d{9})/);
  return match ? match[1] : (saved ?? '');
};

const pick = (showcase: CompanyShowcase, parts: readonly ShowcasePart[]) => Object.fromEntries(parts.map((part) => [part, showcase[part]]));

/*
 * The admin's editor for the Support drawer's sections, numbered in the order members see them. Everything is
 * optional: a section left empty does not show. Settings opens it with only some parts (owner, 2026-12-07: Contact =
 * hotline + social, App download, the drawer's sections), so Save changes only the parts shown here and keeps the rest
 * of the showcase exactly as saved (read again just before saving).
 */
export function CompanyShowcaseEditor({
  profile,
  parts = SHOWCASE_PARTS,
  title = 'Sections of the Support drawer',
  hint = 'Anyone who opens Support, signed in or not, sees these on the right in this order. An empty section is not shown.',
}: {
  profile: CompanyProfile;
  parts?: readonly ShowcasePart[];
  title?: string;
  hint?: string;
}) {
  const t = useT();
  const queryClient = useQueryClient();
  const saved = showcaseOf(profile.showcase);
  const [draft, setDraft] = useState<CompanyShowcase>(() => structuredClone(saved));
  const isChanged = JSON.stringify(pick(draft, parts)) !== JSON.stringify(pick(saved, parts));
  const has = (part: ShowcasePart) => parts.includes(part);
  // Numbered within this editor, in the drawer's order.
  const numberOf = (part: ShowcasePart) => parts.indexOf(part) + 1;

  /** Changes a copy of the draft, so every edit is one plain function. */
  const edit = (change: (next: CompanyShowcase) => void) =>
    setDraft((previous) => {
      const next = structuredClone(previous);
      change(next);
      return next;
    });

  const save = useMutation({
    mutationFn: async () => {
      const latest = showcaseOf((await companyProfileService.get()).showcase);
      return companyProfileService.update({ showcase: { ...latest, ...pick(draft, parts) } });
    },
    onSuccess: (result) => {
      queryClient.setQueryData(COMPANY_PROFILE_QUERY_KEY, result);
      toast.success(translate('The sections were saved'));
    },
    onError: (err) => toast.error(errorMessage(err, translate('It could not be saved'))),
  });

  return (
    <section className="flex w-full flex-col gap-[12px] border-t border-line pt-[24px]">
      <div className="flex flex-col">
        <h3 className="text-[16px] font-semibold text-ink">{t(title)}</h3>
        <span className="text-[12px] font-medium text-muted">{t(hint)}</span>
      </div>

      {has('stats') && (
      <EditorSection number={numberOf('stats')} title={t('Numbers')} hint={t('e.g. 15,000+ service partners, 200,000+ orders')}>
        {draft.stats.map((stat, index) => (
          <RowFrame key={index} index={index} count={draft.stats.length} onMove={(to) => edit((next) => void (next.stats = move(next.stats, index, to)))} onRemove={() => edit((next) => void next.stats.splice(index, 1))}>
            <div className="flex gap-[8px]">
              <Label text="Number" value={stat.value} limit={SHOWCASE_TEXT_LIMITS.statValue}>
                <input value={stat.value} maxLength={SHOWCASE_TEXT_LIMITS.statValue} placeholder="15,000+" onChange={(e) => edit((next) => void (next.stats[index].value = e.target.value))} className={inputClass} />
              </Label>
              <Label text="Of what" value={stat.label} limit={SHOWCASE_TEXT_LIMITS.statLabel}>
                <input value={stat.label} maxLength={SHOWCASE_TEXT_LIMITS.statLabel} placeholder={t('Service partners')} onChange={(e) => edit((next) => void (next.stats[index].label = e.target.value))} className={inputClass} />
              </Label>
            </div>
          </RowFrame>
        ))}
        <AddRowButton label={t('Add a number')} count={draft.stats.length} limit={SHOWCASE_LIMITS.stats} onAdd={() => edit((next) => void next.stats.push({ value: '', label: '' }))} />
      </EditorSection>
      )}

      {has('whyUs') && (
      <EditorSection number={numberOf('whyUs')} title={t('Why us')} hint={t('Points with icons, and one photo')}>
        <Label text="Heading" value={draft.whyUs.title} limit={SHOWCASE_TEXT_LIMITS.heading}>
          <input value={draft.whyUs.title} maxLength={SHOWCASE_TEXT_LIMITS.heading} placeholder={t('Your safety comes first with us')} onChange={(e) => edit((next) => void (next.whyUs.title = e.target.value))} className={inputClass} />
        </Label>
        {draft.whyUs.items.map((item, index) => (
          <RowFrame
            key={index}
            index={index}
            count={draft.whyUs.items.length}
            onMove={(to) => edit((next) => void (next.whyUs.items = move(next.whyUs.items, index, to)))}
            onRemove={() => edit((next) => void next.whyUs.items.splice(index, 1))}
          >
            <Label text="Text" value={item.label} limit={SHOWCASE_TEXT_LIMITS.whyUsItem}>
              <input value={item.label} maxLength={SHOWCASE_TEXT_LIMITS.whyUsItem} placeholder={t('Work with a mask on')} onChange={(e) => edit((next) => void (next.whyUs.items[index].label = e.target.value))} className={inputClass} />
            </Label>
            <IconPicker value={item.icon} onChange={(icon) => edit((next) => void (next.whyUs.items[index].icon = icon))} />
          </RowFrame>
        ))}
        <AddRowButton label={t('Add a point')} count={draft.whyUs.items.length} limit={SHOWCASE_LIMITS.whyUs} onAdd={() => edit((next) => void next.whyUs.items.push({ icon: 'verified', label: '' }))} />
        <ImageField label={t('Photo (wide, 16:9)')} value={draft.whyUs.imageUrl} onChange={(url) => edit((next) => void (next.whyUs.imageUrl = url))} />
      </EditorSection>
      )}

      {has('howItWorks') && (
      <EditorSection number={numberOf('howItWorks')} title={t('How it works')} hint={t('The steps, and a video if you want one')}>
        <Label text="Heading" value={draft.howItWorks.title} limit={SHOWCASE_TEXT_LIMITS.heading}>
          <input value={draft.howItWorks.title} maxLength={SHOWCASE_TEXT_LIMITS.heading} placeholder={t('The easy way to get a service')} onChange={(e) => edit((next) => void (next.howItWorks.title = e.target.value))} className={inputClass} />
        </Label>
        {draft.howItWorks.steps.map((step, index) => (
          <RowFrame
            key={index}
            index={index}
            count={draft.howItWorks.steps.length}
            onMove={(to) => edit((next) => void (next.howItWorks.steps = move(next.howItWorks.steps, index, to)))}
            onRemove={() => edit((next) => void next.howItWorks.steps.splice(index, 1))}
          >
            <Label text="Step name" value={step.title} limit={SHOWCASE_TEXT_LIMITS.stepTitle}>
              <input value={step.title} maxLength={SHOWCASE_TEXT_LIMITS.stepTitle} placeholder={t('Choose a service')} onChange={(e) => edit((next) => void (next.howItWorks.steps[index].title = e.target.value))} className={inputClass} />
            </Label>
            <Label text="Details" value={step.text} limit={SHOWCASE_TEXT_LIMITS.stepText}>
              <textarea value={step.text} rows={2} maxLength={SHOWCASE_TEXT_LIMITS.stepText} placeholder={t('Explain it in a line or two')} onChange={(e) => edit((next) => void (next.howItWorks.steps[index].text = e.target.value))} className={textareaClass} />
            </Label>
          </RowFrame>
        ))}
        <AddRowButton label={t('Add a step')} count={draft.howItWorks.steps.length} limit={SHOWCASE_LIMITS.steps} onAdd={() => edit((next) => void next.howItWorks.steps.push({ title: '', text: '' }))} />
        <Label text="Video link (optional)" hint={t('A YouTube link shows its thumbnail')}>
          <input value={draft.howItWorks.videoUrl ?? ''} maxLength={500} placeholder={t('https://youtu.be/...')} onChange={(e) => edit((next) => void (next.howItWorks.videoUrl = e.target.value || null))} className={inputClass} />
        </Label>
      </EditorSection>
      )}

      {has('stories') && (
      <EditorSection number={numberOf('stories')} title={t('What clients say')} hint={t('Client quotes, with a name and a photo or video')}>
        <Label text="Heading" value={draft.stories.title} limit={SHOWCASE_TEXT_LIMITS.heading}>
          <input value={draft.stories.title} maxLength={SHOWCASE_TEXT_LIMITS.heading} placeholder={t('Real clients, real stories')} onChange={(e) => edit((next) => void (next.stories.title = e.target.value))} className={inputClass} />
        </Label>
        {draft.stories.items.map((story, index) => (
          <RowFrame
            key={index}
            index={index}
            count={draft.stories.items.length}
            onMove={(to) => edit((next) => void (next.stories.items = move(next.stories.items, index, to)))}
            onRemove={() => edit((next) => void next.stories.items.splice(index, 1))}
          >
            <Label text="Quote" value={story.quote} limit={SHOWCASE_TEXT_LIMITS.storyQuote}>
              <textarea value={story.quote} rows={3} maxLength={SHOWCASE_TEXT_LIMITS.storyQuote} placeholder={t('What the client said')} onChange={(e) => edit((next) => void (next.stories.items[index].quote = e.target.value))} className={textareaClass} />
            </Label>
            <div className="flex gap-[8px]">
              <Label text="Name" value={story.name} limit={SHOWCASE_TEXT_LIMITS.storyName}>
                <input value={story.name} maxLength={SHOWCASE_TEXT_LIMITS.storyName} placeholder={t("The client's name")} onChange={(e) => edit((next) => void (next.stories.items[index].name = e.target.value))} className={inputClass} />
              </Label>
              <Label text="Who they are" value={story.role} limit={SHOWCASE_TEXT_LIMITS.storyRole}>
                <input value={story.role} maxLength={SHOWCASE_TEXT_LIMITS.storyRole} placeholder={t('Job, area')} onChange={(e) => edit((next) => void (next.stories.items[index].role = e.target.value))} className={inputClass} />
              </Label>
            </div>
            <ImageField label={t('Photo (optional)')} aspectClass="aspect-square !w-[64px] rounded-full" value={story.photoUrl} onChange={(url) => edit((next) => void (next.stories.items[index].photoUrl = url))} />
            <Label text="Video link (optional)">
              <input value={story.videoUrl ?? ''} maxLength={500} placeholder={t('https://youtu.be/...')} onChange={(e) => edit((next) => void (next.stories.items[index].videoUrl = e.target.value || null))} className={inputClass} />
            </Label>
          </RowFrame>
        ))}
        <AddRowButton
          label={t('Add a story')}
          count={draft.stories.items.length}
          limit={SHOWCASE_LIMITS.stories}
          onAdd={() => edit((next) => void next.stories.items.push({ quote: '', name: '', role: '', photoUrl: null, videoUrl: null }))}
        />
      </EditorSection>
      )}

      {/*
        * The Support chat's own face: what a member sees at the top of their Support chat and in their chat list.
        * It stands alone (owner, 2026-12-18): a field left empty shows as a skeleton, never the company profile's.
        */}
      {has('support') && (
      <EditorSection number={numberOf('support')} title={t('Support chat')} hint={t("Shown at the top of every member's Support chat")}>
        <ImageField
          label={t('Profile picture')}
          value={draft.support.logoUrl}
          onChange={(url) => edit((next) => void (next.support.logoUrl = url))}
          aspectClass="aspect-square"
        />
        {/* Each line twice: the reader's language decides which one Support shows (owner, 2026-12-29). */}
        <Label text="Name (English)" value={draft.support.name} limit={SUPPORT_LIMITS.name}>
          <input
            value={draft.support.name}
            maxLength={SUPPORT_LIMITS.name}
            placeholder={t('Support')}
            onChange={(e) => edit((next) => void (next.support.name = e.target.value))}
            className={inputClass}
          />
        </Label>
        <Label text="Name (Bangla)" hint="Empty: the English line is shown" value={draft.support.nameBn} limit={SUPPORT_LIMITS.name}>
          <input
            value={draft.support.nameBn}
            maxLength={SUPPORT_LIMITS.name}
            placeholder={t('Support')}
            onChange={(e) => edit((next) => void (next.support.nameBn = e.target.value))}
            className={inputClass}
          />
        </Label>
        <Label text="Tagline (English)" value={draft.support.tagline} limit={SUPPORT_LIMITS.tagline}>
          <input
            value={draft.support.tagline}
            maxLength={SUPPORT_LIMITS.tagline}
            placeholder={t('Our team is always beside you')}
            onChange={(e) => edit((next) => void (next.support.tagline = e.target.value))}
            className={inputClass}
          />
        </Label>
        <Label text="Tagline (Bangla)" hint="Empty: the English line is shown" value={draft.support.taglineBn} limit={SUPPORT_LIMITS.tagline}>
          <input
            value={draft.support.taglineBn}
            maxLength={SUPPORT_LIMITS.tagline}
            placeholder={t('Our team is always beside you')}
            onChange={(e) => edit((next) => void (next.support.taglineBn = e.target.value))}
            className={inputClass}
          />
        </Label>
      </EditorSection>
      )}

      {has('app') && (
      <EditorSection number={numberOf('app')} title={t('App download')} hint={t('The Google Play and App Store links')}>
        <Label text="Heading" value={draft.app.title} limit={SHOWCASE_TEXT_LIMITS.heading}>
          <input value={draft.app.title} maxLength={SHOWCASE_TEXT_LIMITS.heading} placeholder={t('Any service, any time, anywhere')} onChange={(e) => edit((next) => void (next.app.title = e.target.value))} className={inputClass} />
        </Label>
        <Label text="One line" value={draft.app.text} limit={SHOWCASE_TEXT_LIMITS.appText}>
          <input value={draft.app.text} maxLength={SHOWCASE_TEXT_LIMITS.appText} placeholder={t('Ordering is easier in the app')} onChange={(e) => edit((next) => void (next.app.text = e.target.value))} className={inputClass} />
        </Label>
        <Label text="Google Play link">
          <input value={draft.app.playStoreUrl ?? ''} maxLength={500} placeholder={t('https://play.google.com/store/apps/details?id=...')} onChange={(e) => edit((next) => void (next.app.playStoreUrl = e.target.value || null))} className={inputClass} />
        </Label>
        <Label text="App Store link">
          <input value={draft.app.appStoreUrl ?? ''} maxLength={500} placeholder={t('https://apps.apple.com/...')} onChange={(e) => edit((next) => void (next.app.appStoreUrl = e.target.value || null))} className={inputClass} />
        </Label>
      </EditorSection>
      )}

      {has('hotline') && (
      <EditorSection number={numberOf('hotline')} title={t('Call and WhatsApp')} hint={t('The call and WhatsApp buttons in Support')}>
        <Label text="Text" value={draft.hotline.text} limit={SHOWCASE_TEXT_LIMITS.hotlineText}>
          <input value={draft.hotline.text} maxLength={SHOWCASE_TEXT_LIMITS.hotlineText} placeholder={t('Cannot find the service you want? Call us 24/7')} onChange={(e) => edit((next) => void (next.hotline.text = e.target.value))} className={inputClass} />
        </Label>
        <Label text="Number" hint={t('Digits only')}>
          <input value={draft.hotline.phone ?? ''} maxLength={40} inputMode="tel" placeholder={t('16xxx')} onChange={(e) => edit((next) => void (next.hotline.phone = e.target.value || null))} className={inputClass} />
        </Label>
        {/* Saved with the social links (same Save), so only where those are edited too. */}
        {has('social') && (
          <Label text="WhatsApp number" hint={t('Empty = the call number is used')}>
            <input value={whatsappShown(draft.social.whatsapp)} maxLength={500} inputMode="tel" placeholder="01XXXXXXXXX" onChange={(e) => edit((next) => void (next.social.whatsapp = whatsappLink(e.target.value)))} className={inputClass} />
          </Label>
        )}
      </EditorSection>
      )}

      {has('social') && (
      <EditorSection number={numberOf('social')} title={t('Social media')} hint={t('Icons beside the logo. No link, no icon.')}>
        {/* WhatsApp is the number field in the hotline section above. */}
        {SOCIAL_NETWORKS.filter((network) => network !== 'whatsapp').map((network) => (
          <Label key={network} text={SOCIAL_LABEL[network]}>
            <span className="flex items-center gap-[8px]">
              <HugeiconsIcon icon={SOCIAL_ICON[network]} size={20} strokeWidth={1.8} className="shrink-0 text-ink" />
              <input
                value={draft.social[network] ?? ''}
                maxLength={500}
                inputMode="url"
                placeholder={t('https://...')}
                onChange={(e) => edit((next) => void (next.social[network] = e.target.value || null))}
                className={inputClass}
              />
            </span>
          </Label>
        ))}
      </EditorSection>
      )}

      <div className="sticky bottom-0 -mx-[2px] flex items-center justify-end gap-[8px] bg-white/95 py-[10px] backdrop-blur">
        {isChanged && (
          <button type="button" onClick={() => setDraft(structuredClone(saved))} className={smallButtonClass}>
            {t('Cancel')}
          </button>
        )}
        <button
          type="button"
          disabled={!isChanged || save.isPending}
          onClick={() => save.mutate()}
          className="h-[40px] cursor-pointer rounded-[10px] bg-primary px-[16px] text-[14px] font-semibold text-white transition-colors hover:bg-primary/90 disabled:cursor-not-allowed disabled:bg-primary-disabled"
        >
          {save.isPending ? t('Saving...') : t('Save the sections')}
        </button>
      </div>
    </section>
  );
}
