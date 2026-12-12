'use client';

import { ReactNode, useRef, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { HugeiconsIcon } from '@hugeicons/react';
import { Add01Icon, ArrowDown01Icon, ArrowUp01Icon, Delete02Icon, ImageAdd01Icon } from '@hugeicons/core-free-icons';
import { adminService } from '@/services/admin.service';
import { COMPANY_PROFILE_QUERY_KEY, CompanyProfile, companyProfileService } from '@/services/company-profile.service';
import { CompanyShowcase, SHOWCASE_ICON, SHOWCASE_ICONS, SHOWCASE_LIMITS, SOCIAL_NETWORKS, SUPPORT_LIMITS, ShowcaseIcon, showcaseOf } from '@/lib/company-showcase';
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

function Label({ text, hint, children }: { text: string; hint?: string; children: ReactNode }) {
  return (
    <label className="flex w-full flex-col gap-[4px]">
      <span className="text-[12px] font-semibold text-muted">{text}</span>
      {children}
      {hint && <span className="text-[11px] font-medium text-muted/80">{hint}</span>}
    </label>
  );
}

/** One collapsible block of the editor (closed by default, so the long form stays easy to scan). */
function EditorSection({ number, title, hint, children }: { number: number; title: string; hint: string; children: ReactNode }) {
  return (
    <details className="group rounded-[14px] border border-line bg-white open:shadow-[0_2px_10px_rgba(32,41,57,0.05)]">
      <summary className="flex cursor-pointer list-none items-center gap-[10px] p-[14px] [&::-webkit-details-marker]:hidden">
        <span className="flex size-[26px] shrink-0 items-center justify-center rounded-full bg-primary text-[12px] font-bold text-white">{number}</span>
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="text-[14px] font-semibold text-ink">{title}</span>
          <span className="truncate text-[12px] font-medium text-muted">{hint}</span>
        </span>
        <HugeiconsIcon icon={ArrowDown01Icon} size={18} className="shrink-0 text-muted transition-transform group-open:rotate-180" />
      </summary>
      <div className="flex flex-col gap-[14px] border-t border-line p-[14px]">{children}</div>
    </details>
  );
}

/** A list row's frame: its number, the fields, and move up / move down / remove. */
function RowFrame({ index, count, onMove, onRemove, children }: { index: number; count: number; onMove: (to: number) => void; onRemove: () => void; children: ReactNode }) {
  return (
    <div className="flex gap-[8px] rounded-[12px] bg-surface p-[10px]">
      <div className="flex shrink-0 flex-col items-center gap-[2px]">
        <span className="text-[12px] font-bold text-muted">{index + 1}</span>
        <button type="button" aria-label="উপরে নিন" disabled={index === 0} onClick={() => onMove(index - 1)} className={`${iconButtonClass} text-ink hover:bg-white`}>
          <HugeiconsIcon icon={ArrowUp01Icon} size={16} />
        </button>
        <button type="button" aria-label="নিচে নিন" disabled={index === count - 1} onClick={() => onMove(index + 1)} className={`${iconButtonClass} text-ink hover:bg-white`}>
          <HugeiconsIcon icon={ArrowDown01Icon} size={16} />
        </button>
        <button type="button" aria-label="মুছুন" onClick={onRemove} className={`${iconButtonClass} text-[#d64545] hover:bg-[#fdecec]`}>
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
  const [isUploading, setIsUploading] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  const pick = async (file: File) => {
    if (file.size > MAX_IMAGE_BYTES) {
      toast.error('ছবি 20MB-এর বেশি হতে পারবে না');
      return;
    }
    setIsUploading(true);
    try {
      onChange(await adminService.uploadServicePicture(file));
    } catch (err) {
      toast.error(errorMessage(err, 'ছবি আপলোড হয়নি'));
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
            {isUploading ? 'আপলোড হচ্ছে...' : 'বদলান'}
          </button>
          <button type="button" onClick={() => onChange(null)} className={`${smallButtonClass} text-[#d64545]`}>
            সরান
          </button>
        </div>
      ) : (
        <button type="button" onClick={() => input.current?.click()} disabled={isUploading} className={`${smallButtonClass} self-start`}>
          <HugeiconsIcon icon={ImageAdd01Icon} size={16} />
          {isUploading ? 'আপলোড হচ্ছে...' : 'ছবি যোগ করুন'}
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
  return (
    <div className="flex flex-wrap gap-[6px]" role="radiogroup" aria-label="আইকন">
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
  title = 'Support ড্রয়ারের সেকশন',
  hint = 'সবাই (লগ ইন ছাড়াও) Support খুললে ডানে এগুলো এই ক্রমে দেখে। যে সেকশন ফাঁকা থাকবে, সেটা দেখাবে না।',
}: {
  profile: CompanyProfile;
  parts?: readonly ShowcasePart[];
  title?: string;
  hint?: string;
}) {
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
      toast.success('সেকশনগুলো সেভ হয়েছে');
    },
    onError: (err) => toast.error(errorMessage(err, 'সেভ করা যায়নি')),
  });

  return (
    <section className="flex w-full flex-col gap-[12px] border-t border-line pt-[24px]">
      <div className="flex flex-col">
        <h3 className="text-[16px] font-semibold text-ink">{title}</h3>
        <span className="text-[12px] font-medium text-muted">{hint}</span>
      </div>

      {has('stats') && (
      <EditorSection number={numberOf('stats')} title="সংখ্যা" hint="যেমন ১৫,০০০+ সার্ভিস প্রোভাইডার, ২,০০,০০০+ অর্ডার">
        {draft.stats.map((stat, index) => (
          <RowFrame key={index} index={index} count={draft.stats.length} onMove={(to) => edit((next) => void (next.stats = move(next.stats, index, to)))} onRemove={() => edit((next) => void next.stats.splice(index, 1))}>
            <div className="flex gap-[8px]">
              <Label text="সংখ্যা">
                <input value={stat.value} maxLength={20} placeholder="১৫,০০০+" onChange={(e) => edit((next) => void (next.stats[index].value = e.target.value))} className={inputClass} />
              </Label>
              <Label text="কিসের">
                <input value={stat.label} maxLength={40} placeholder="সার্ভিস প্রোভাইডার" onChange={(e) => edit((next) => void (next.stats[index].label = e.target.value))} className={inputClass} />
              </Label>
            </div>
          </RowFrame>
        ))}
        <AddRowButton label="সংখ্যা যোগ করুন" count={draft.stats.length} limit={SHOWCASE_LIMITS.stats} onAdd={() => edit((next) => void next.stats.push({ value: '', label: '' }))} />
      </EditorSection>
      )}

      {has('whyUs') && (
      <EditorSection number={numberOf('whyUs')} title="কেন আমরা" hint="নিরাপত্তা আর সুবিধার পয়েন্ট, আইকনসহ, আর একটা ছবি">
        <Label text="শিরোনাম">
          <input value={draft.whyUs.title} maxLength={80} placeholder="আপনার নিরাপত্তাই আমাদের প্রথম চিন্তা" onChange={(e) => edit((next) => void (next.whyUs.title = e.target.value))} className={inputClass} />
        </Label>
        {draft.whyUs.items.map((item, index) => (
          <RowFrame
            key={index}
            index={index}
            count={draft.whyUs.items.length}
            onMove={(to) => edit((next) => void (next.whyUs.items = move(next.whyUs.items, index, to)))}
            onRemove={() => edit((next) => void next.whyUs.items.splice(index, 1))}
          >
            <Label text="লেখা">
              <input value={item.label} maxLength={40} placeholder="মাস্ক পরে কাজ" onChange={(e) => edit((next) => void (next.whyUs.items[index].label = e.target.value))} className={inputClass} />
            </Label>
            <IconPicker value={item.icon} onChange={(icon) => edit((next) => void (next.whyUs.items[index].icon = icon))} />
          </RowFrame>
        ))}
        <AddRowButton label="পয়েন্ট যোগ করুন" count={draft.whyUs.items.length} limit={SHOWCASE_LIMITS.whyUs} onAdd={() => edit((next) => void next.whyUs.items.push({ icon: 'verified', label: '' }))} />
        <ImageField label="ছবি (চওড়া, ১৬:৯)" value={draft.whyUs.imageUrl} onChange={(url) => edit((next) => void (next.whyUs.imageUrl = url))} />
      </EditorSection>
      )}

      {has('howItWorks') && (
      <EditorSection number={numberOf('howItWorks')} title="কিভাবে কাজ করে" hint="সার্ভিস নেওয়ার ধাপ, আর চাইলে একটা ভিডিও">
        <Label text="শিরোনাম">
          <input value={draft.howItWorks.title} maxLength={80} placeholder="সার্ভিস নেওয়ার সহজ উপায়" onChange={(e) => edit((next) => void (next.howItWorks.title = e.target.value))} className={inputClass} />
        </Label>
        {draft.howItWorks.steps.map((step, index) => (
          <RowFrame
            key={index}
            index={index}
            count={draft.howItWorks.steps.length}
            onMove={(to) => edit((next) => void (next.howItWorks.steps = move(next.howItWorks.steps, index, to)))}
            onRemove={() => edit((next) => void next.howItWorks.steps.splice(index, 1))}
          >
            <Label text="ধাপের নাম">
              <input value={step.title} maxLength={60} placeholder="সার্ভিস বেছে নিন" onChange={(e) => edit((next) => void (next.howItWorks.steps[index].title = e.target.value))} className={inputClass} />
            </Label>
            <Label text="বিস্তারিত">
              <textarea value={step.text} rows={2} maxLength={240} placeholder="এক-দুই লাইনে বুঝিয়ে দিন" onChange={(e) => edit((next) => void (next.howItWorks.steps[index].text = e.target.value))} className={textareaClass} />
            </Label>
          </RowFrame>
        ))}
        <AddRowButton label="ধাপ যোগ করুন" count={draft.howItWorks.steps.length} limit={SHOWCASE_LIMITS.steps} onAdd={() => edit((next) => void next.howItWorks.steps.push({ title: '', text: '' }))} />
        <Label text="ভিডিও লিংক (ঐচ্ছিক)" hint="YouTube লিংক দিলে তার ছবি দেখাবে; চাপলে নতুন ট্যাবে খুলবে।">
          <input value={draft.howItWorks.videoUrl ?? ''} maxLength={500} placeholder="https://youtu.be/..." onChange={(e) => edit((next) => void (next.howItWorks.videoUrl = e.target.value || null))} className={inputClass} />
        </Label>
      </EditorSection>
      )}

      {has('stories') && (
      <EditorSection number={numberOf('stories')} title="গ্রাহকের কথা" hint="সন্তুষ্ট গ্রাহকের উক্তি, নাম, ছবি বা ভিডিও">
        <Label text="শিরোনাম">
          <input value={draft.stories.title} maxLength={80} placeholder="সত্যিকারের গ্রাহক, সত্যিকারের গল্প" onChange={(e) => edit((next) => void (next.stories.title = e.target.value))} className={inputClass} />
        </Label>
        {draft.stories.items.map((story, index) => (
          <RowFrame
            key={index}
            index={index}
            count={draft.stories.items.length}
            onMove={(to) => edit((next) => void (next.stories.items = move(next.stories.items, index, to)))}
            onRemove={() => edit((next) => void next.stories.items.splice(index, 1))}
          >
            <Label text="উক্তি">
              <textarea value={story.quote} rows={3} maxLength={400} placeholder="গ্রাহক যা বলেছেন" onChange={(e) => edit((next) => void (next.stories.items[index].quote = e.target.value))} className={textareaClass} />
            </Label>
            <div className="flex gap-[8px]">
              <Label text="নাম">
                <input value={story.name} maxLength={60} placeholder="গ্রাহকের নাম" onChange={(e) => edit((next) => void (next.stories.items[index].name = e.target.value))} className={inputClass} />
              </Label>
              <Label text="পরিচয়">
                <input value={story.role} maxLength={80} placeholder="পেশা, এলাকা" onChange={(e) => edit((next) => void (next.stories.items[index].role = e.target.value))} className={inputClass} />
              </Label>
            </div>
            <ImageField label="ছবি (ঐচ্ছিক)" aspectClass="aspect-square !w-[64px] rounded-full" value={story.photoUrl} onChange={(url) => edit((next) => void (next.stories.items[index].photoUrl = url))} />
            <Label text="ভিডিও লিংক (ঐচ্ছিক)">
              <input value={story.videoUrl ?? ''} maxLength={500} placeholder="https://youtu.be/..." onChange={(e) => edit((next) => void (next.stories.items[index].videoUrl = e.target.value || null))} className={inputClass} />
            </Label>
          </RowFrame>
        ))}
        <AddRowButton
          label="গল্প যোগ করুন"
          count={draft.stories.items.length}
          limit={SHOWCASE_LIMITS.stories}
          onAdd={() => edit((next) => void next.stories.items.push({ quote: '', name: '', role: '', photoUrl: null, videoUrl: null }))}
        />
      </EditorSection>
      )}

      {/*
        * The Support chat's own face (owner, 2026-12-12): what a customer, provider or technician sees at the top of
        * their Support chat and in their chat list. Each field left empty keeps the company profile's value.
        */}
      {has('support') && (
      <EditorSection number={numberOf('support')} title="সাপোর্ট চ্যাটের পরিচয়" hint="কাস্টমার, প্রোভাইডার ও টেকনিশিয়ান চ্যাটের উপরে যা দেখেন">
        <ImageField
          label="প্রোফাইল পিকচার"
          value={draft.support.logoUrl}
          onChange={(url) => edit((next) => void (next.support.logoUrl = url))}
          aspectClass="aspect-square"
        />
        <Label text="হেড (নাম)" hint="ফাঁকা রাখলে কোম্পানি প্রোফাইলের নাম দেখাবে">
          <input
            value={draft.support.name}
            maxLength={SUPPORT_LIMITS.name}
            placeholder="Support"
            onChange={(e) => edit((next) => void (next.support.name = e.target.value))}
            className={inputClass}
          />
        </Label>
        <Label text="সাব-হেড" hint="ফাঁকা রাখলে কোম্পানি প্রোফাইলের ট্যাগলাইন দেখাবে">
          <input
            value={draft.support.tagline}
            maxLength={SUPPORT_LIMITS.tagline}
            placeholder="আমাদের টিম সবসময় আপনার পাশে"
            onChange={(e) => edit((next) => void (next.support.tagline = e.target.value))}
            className={inputClass}
          />
        </Label>
      </EditorSection>
      )}

      {has('app') && (
      <EditorSection number={numberOf('app')} title="অ্যাপ ডাউনলোড" hint="Google Play আর App Store-এর লিংক">
        <Label text="শিরোনাম">
          <input value={draft.app.title} maxLength={80} placeholder="যেকোনো সার্ভিস, যেকোনো সময়, যেকোনো জায়গায়" onChange={(e) => edit((next) => void (next.app.title = e.target.value))} className={inputClass} />
        </Label>
        <Label text="এক লাইন">
          <input value={draft.app.text} maxLength={160} placeholder="অ্যাপে অর্ডার আরও সহজ" onChange={(e) => edit((next) => void (next.app.text = e.target.value))} className={inputClass} />
        </Label>
        <Label text="Google Play লিংক">
          <input value={draft.app.playStoreUrl ?? ''} maxLength={500} placeholder="https://play.google.com/store/apps/details?id=..." onChange={(e) => edit((next) => void (next.app.playStoreUrl = e.target.value || null))} className={inputClass} />
        </Label>
        <Label text="App Store লিংক">
          <input value={draft.app.appStoreUrl ?? ''} maxLength={500} placeholder="https://apps.apple.com/..." onChange={(e) => edit((next) => void (next.app.appStoreUrl = e.target.value || null))} className={inputClass} />
        </Label>
      </EditorSection>
      )}

      {has('hotline') && (
      <EditorSection number={numberOf('hotline')} title="কল ও WhatsApp" hint="Support-এ নামের নিচে কল ও WhatsApp বোতাম, শেষে কল করার বড় বোতাম">
        <Label text="লেখা">
          <input value={draft.hotline.text} maxLength={120} placeholder="পছন্দের সার্ভিস খুঁজে পাচ্ছেন না? ২৪/৭ কল করুন" onChange={(e) => edit((next) => void (next.hotline.text = e.target.value))} className={inputClass} />
        </Label>
        <Label text="নম্বর" hint="শুধু অঙ্ক, যেমন 16xxx বা +8801XXXXXXXXX">
          <input value={draft.hotline.phone ?? ''} maxLength={40} inputMode="tel" placeholder="16xxx" onChange={(e) => edit((next) => void (next.hotline.phone = e.target.value || null))} className={inputClass} />
        </Label>
        {/* Saved with the social links (same Save), so only where those are edited too. */}
        {has('social') && (
          <Label text="WhatsApp নম্বর" hint="Support-এ কল বোতামের পাশে WhatsApp বোতাম; খালি রাখলে কলের নম্বরটাই WhatsApp-এ খোলে">
            <input value={whatsappShown(draft.social.whatsapp)} maxLength={500} inputMode="tel" placeholder="01XXXXXXXXX" onChange={(e) => edit((next) => void (next.social.whatsapp = whatsappLink(e.target.value)))} className={inputClass} />
          </Label>
        )}
      </EditorSection>
      )}

      {has('social') && (
      <EditorSection number={numberOf('social')} title="সোশ্যাল মিডিয়া" hint="লোগোর ডান পাশে ছোট আইকন; লিংক না দিলে সেই আইকন দেখাবে না">
        {/* WhatsApp is the number field in the hotline section above. */}
        {SOCIAL_NETWORKS.filter((network) => network !== 'whatsapp').map((network) => (
          <Label key={network} text={SOCIAL_LABEL[network]}>
            <span className="flex items-center gap-[8px]">
              <HugeiconsIcon icon={SOCIAL_ICON[network]} size={20} strokeWidth={1.8} className="shrink-0 text-ink" />
              <input
                value={draft.social[network] ?? ''}
                maxLength={500}
                inputMode="url"
                placeholder="https://..."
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
            বাতিল
          </button>
        )}
        <button
          type="button"
          disabled={!isChanged || save.isPending}
          onClick={() => save.mutate()}
          className="h-[40px] cursor-pointer rounded-[10px] bg-primary px-[16px] text-[14px] font-semibold text-white transition-colors hover:bg-primary/90 disabled:cursor-not-allowed disabled:bg-primary-disabled"
        >
          {save.isPending ? 'সেভ হচ্ছে...' : 'সেকশন সেভ করুন'}
        </button>
      </div>
    </section>
  );
}
