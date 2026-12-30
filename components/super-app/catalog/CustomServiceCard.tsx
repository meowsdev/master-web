'use client';

import Image from 'next/image';
import { useRef, useState } from 'react';
import { toast } from 'sonner';
import { HugeiconsIcon } from '@hugeicons/react';
import { Calendar03Icon, HandshakeIcon, PencilEdit01Icon } from '@hugeicons/core-free-icons';
import { translate, useLocalizedName, useT } from '@/lib/i18n';
import { adminService } from '@/services/admin.service';
import { orderErrorMessage } from '@/hooks/useOrderPlaceFields';
import { Skeleton } from '@/components/ui/Skeleton';

/*
 * The Custom order card that closes every main service's package list, and the admin editor behind its pencil.
 * It lives here rather than in ServicesTab so that file stays about the package list (AGENTS.md rule 5).
 */

/** The Custom card as an admin saves it; a blank line = nothing written yet. */
export interface CustomCardWording {
  title: string;
  subtitle: string;
  /** The same two lines in Bangla; empty = the English line is shown in both languages. */
  titleBn: string;
  subtitleBn: string;
  /** #RRGGBB; null = white. */
  color: string | null;
  /** An uploaded picture; null = nothing uploaded yet. */
  iconUrl: string | null;
}

const CUSTOM_ICON_MAX_BYTES = 5 * 1024 * 1024;
const CUSTOM_TITLE_MAX = 60;
const CUSTOM_SUBTITLE_MAX = 100;

/** True when the value is a usable picture source (an absolute URL or a path), not a leftover emoji or name. */
const isImageSource = (value?: string | null) => Boolean(value && /^(https?:)?\/\/|^\//.test(value));

/** The card's picture, the same size as a package card's: the admin's upload, or a skeleton while nothing is uploaded. */
function CustomCardIcon({ iconUrl, size = 92 }: { iconUrl?: string | null; size?: number }) {
  return (
    <span style={{ width: size, height: size }} className="relative flex shrink-0 items-center justify-center overflow-hidden rounded-[10px] bg-white text-primary">
      {isImageSource(iconUrl) ? (
        <Image src={iconUrl!} alt="" fill sizes={`${size}px`} unoptimized className="object-cover" />
      ) : (
        // Nothing uploaded yet: a skeleton, never a built-in icon (owner's rule).
        <Skeleton className="size-full rounded-[10px]" />
      )}
    </span>
  );
}

const HEX_COLOR = /^#[0-9a-fA-F]{6}$/;
/** The card's background: the admin's colour when it is a valid #RRGGBB, else white. */
const cardBackground = (color: string | null | undefined) => (color && HEX_COLOR.test(color) ? color : '#FFFFFF');
/** True for a dark background (relative luminance below the midpoint), where the card's text turns white to stay readable. */
const isDarkBackground = (color: string | null | undefined) => {
  if (!color || !HEX_COLOR.test(color)) return false;
  const [r, g, b] = [1, 3, 5].map((at) => {
    const channel = parseInt(color.slice(at, at + 2), 16) / 255;
    return channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b < 0.4;
};

/* What an admin writes in the editor is shown there as a hint only: the card itself never prints it. */
const customTitleHint = () => translate('Not in the list? Place a Custom order');
const customSubtitleHint = () => translate('Visit free \u00b7 no charge if you do not like the price');

/*
 * After the packages: for a problem the list does not have. Laid out exactly like a package card (two lines beside the
 * 64px picture, then the 44px Tap to Schedule bar), so the two sit level in the list. Clients: the whole card opens
 * the Custom request. Staff with service rights: a pencil writes its picture and its two lines, in both languages.
 * Nothing written yet = a skeleton in that line's place (owner's rule): the card never shows built-in wording or a
 * built-in icon of its own. What an admin writes has to stay true: the visit is free, the partner sends a price after
 * it, and rejecting that price cancels the order with nothing to pay.
 */
export function CustomServiceCard({ design, onSelect, onSave }: {
  design: CustomCardWording;
  onSelect: () => void;
  /** Staff only: saves new wording (blank = nothing written). */
  onSave?: (wording: CustomCardWording) => Promise<unknown>;
}) {
  const t = useT();
  const l = useLocalizedName();
  const [isEditing, setIsEditing] = useState(false);
  if (isEditing && onSave) {
    return <CustomCardEditor design={design} onSave={onSave} onClose={() => setIsEditing(false)} />;
  }
  // The reader's language picks the pair; a missing Bangla line falls back to the English one (useLocalizedName).
  const title = l(design.title, design.titleBn).trim();
  const subtitle = l(design.subtitle, design.subtitleBn).trim();
  // Staff open the editor from the card; clients open the Custom request.
  const open = onSave ? () => setIsEditing(true) : onSelect;
  // Any colour an admin picks stays readable: dark backgrounds get white text.
  const textTone = isDarkBackground(design.color) ? 'text-white' : 'text-ink';
  return (
    <div
      style={{ backgroundColor: cardBackground(design.color) }}
      className="group w-full rounded-[14px] border border-line p-[12px] shadow-[0_1px_2px_rgba(0,0,0,0.06)] transition-all duration-200 gradient-frame-hover hover:shadow-md"
    >
      <button type="button" onClick={open} className="flex w-full cursor-pointer gap-[12px] text-left focus-visible:outline-none">
        <CustomCardIcon iconUrl={design.iconUrl} />
        <span className="flex min-w-0 flex-1 flex-col gap-[6px]">
          {/* Each line waits for what an admin saved: a skeleton of its size until then, never standard wording. */}
          <span className="flex items-start justify-between gap-[8px]">
            {title ? (
              <span className={`line-clamp-2 min-w-0 flex-1 text-[15px] font-semibold leading-snug tracking-[-0.2px] ${textTone}`}>{title}</span>
            ) : (
              <Skeleton className="h-[20px] w-[70%] rounded-[4px]" />
            )}
            {/* No number to show: the price is agreed after the free visit. */}
            <span className="shrink-0 text-[15px] font-bold leading-snug text-brand-red">{t('Custom')}</span>
          </span>
          {subtitle ? (
            <span className={`line-clamp-2 text-[13px] font-normal leading-relaxed ${isDarkBackground(design.color) ? 'text-white' : 'text-muted'}`}>{subtitle}</span>
          ) : (
            <Skeleton className="h-[20px] w-[90%] rounded-[4px]" />
          )}
        </span>
      </button>

      <div className="mt-[12px] flex items-center justify-between gap-[8px]">
        <span className={`flex min-w-0 items-center gap-[6px] text-[12px] font-medium ${isDarkBackground(design.color) ? 'text-white' : 'text-muted'}`}>
          <HugeiconsIcon icon={HandshakeIcon} size={16} strokeWidth={1.6} className="shrink-0" />
          <span className="truncate">{t('Negotiable')}</span>
        </span>
        <div className="flex shrink-0 items-center gap-[8px]">
          {/* The same quiet outline as a package card's (owner, 2026-12-30). */}
          <button
            type="button"
            onClick={open}
            className="flex h-[34px] cursor-pointer items-center gap-[6px] rounded-[10px] border border-line bg-white px-[12px] text-[12px] font-semibold text-ink transition-colors hover:bg-surface"
          >
            <HugeiconsIcon icon={Calendar03Icon} size={16} strokeWidth={1.6} />
            {t('Tap to Schedule')}
          </button>
          {onSave && (
            <button
              type="button"
              aria-label={t('Edit Custom card')}
              title={t('Change the Custom card (on every service)')}
              onClick={() => setIsEditing(true)}
              className={`flex size-[30px] cursor-pointer items-center justify-center rounded-full transition-colors hover:bg-surface ${textTone}`}
            >
              <HugeiconsIcon icon={PencilEdit01Icon} size={22} strokeWidth={1.6} />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

/** One line of the card in both languages: English above, Bangla under it, each with its own counter. */
function WordingField({ label, max, english, bangla, hint, onEnglish, onBangla }: {
  label: string;
  max: number;
  english: string;
  bangla: string;
  hint: string;
  onEnglish: (value: string) => void;
  onBangla: (value: string) => void;
}) {
  const t = useT();
  const field = 'w-full rounded-[8px] border border-line bg-white px-[10px] py-[8px] text-[14px] text-ink outline-none focus:border-primary';
  const row = 'flex justify-between text-[12px] font-medium text-muted';
  return (
    <div className="flex flex-col gap-[8px]">
      <span className="text-[13px] font-semibold uppercase tracking-[0.5px] text-muted">{label}</span>
      <label className="flex flex-col gap-[4px]">
        <span className={row}>
          {t('English')} <span>{english.length}/{max}</span>
        </span>
        <input value={english} onChange={(event) => onEnglish(event.target.value)} maxLength={max} placeholder={hint} className={field} />
      </label>
      <label className="flex flex-col gap-[4px]">
        <span className={row}>
          {t('Bangla')} <span>{bangla.length}/{max}</span>
        </span>
        {/* Left empty, the card falls back to the English line, so Bangla readers still see something. */}
        <input value={bangla} onChange={(event) => onBangla(event.target.value)} maxLength={max} placeholder={t('Empty: the English line is shown')} className={field} />
      </label>
    </div>
  );
}

/*
 * Admin: the Custom card for every main service. The picture and the two lines are edited here, each line in English
 * and in Bangla (owner, 2026-12-29), and nothing else. The background colour stays as it was saved and is carried
 * through every Save untouched, so an older colour is never lost by editing the wording.
 */
function CustomCardEditor({ design, onSave, onClose }: {
  design: CustomCardWording;
  onSave: (wording: CustomCardWording) => Promise<unknown>;
  onClose: () => void;
}) {
  const t = useT();
  const [draftTitle, setDraftTitle] = useState(design.title);
  const [draftSubtitle, setDraftSubtitle] = useState(design.subtitle);
  const [draftTitleBn, setDraftTitleBn] = useState(design.titleBn);
  const [draftSubtitleBn, setDraftSubtitleBn] = useState(design.subtitleBn);
  // Not editable here any more; kept so Save writes back the colour that is already stored.
  const savedColor = design.color || null;
  // The picture: uploaded as soon as it is picked (like a profile photo), saved with the rest on Save.
  const [draftIcon, setDraftIcon] = useState(design.iconUrl);
  const [isUploading, setIsUploading] = useState(false);
  const iconInput = useRef<HTMLInputElement>(null);
  const pickIcon = async (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      toast.error(t('Only a picture can be used'));
      return;
    }
    if (file.size > CUSTOM_ICON_MAX_BYTES) {
      toast.error(translate('The picture cannot be larger than 5MB'));
      return;
    }
    setIsUploading(true);
    try {
      setDraftIcon(await adminService.uploadServicePicture(file));
    } catch (error) {
      toast.error(orderErrorMessage(error, translate('The picture was not uploaded')));
    } finally {
      setIsUploading(false);
    }
  };
  const [isSaving, setIsSaving] = useState(false);
  const save = async (wording: CustomCardWording) => {
    setIsSaving(true);
    try {
      await onSave(wording);
      onClose();
    } catch {
      // The caller already showed the error; the form stays open to try again.
    } finally {
      setIsSaving(false);
    }
  };
  const hasAnything = Boolean(design.title || design.subtitle || design.titleBn || design.subtitleBn || design.iconUrl);
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        if (isUploading) return;
        void save({
          title: draftTitle.trim(),
          subtitle: draftSubtitle.trim(),
          titleBn: draftTitleBn.trim(),
          subtitleBn: draftSubtitleBn.trim(),
          color: savedColor,
          iconUrl: draftIcon,
        });
      }}
      style={{ backgroundColor: cardBackground(savedColor) }}
      className="gradient-frame flex w-full flex-col gap-[24px] rounded-[4px] border border-line p-[16px]"
    >
      <p className="text-[14px] font-semibold text-ink">{t('Custom card (the same on every service)')}</p>
      {/* The picture beside the two lines, shown as the card will show it. */}
      <div className="group flex items-center gap-[12px]">
        <CustomCardIcon iconUrl={draftIcon} size={64} />
        <div className="flex flex-col gap-[6px]">
          <span className="text-[12px] font-medium text-muted">{t('Icon (a picture; square looks best)')}</span>
          <div className="flex flex-wrap gap-[8px]">
            <input
              ref={iconInput}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              className="hidden"
              onChange={(event) => {
                void pickIcon(event.target.files?.[0]);
                event.target.value = '';
              }}
            />
            <button type="button" onClick={() => iconInput.current?.click()} disabled={isUploading || isSaving} className="h-[40px] cursor-pointer rounded-[10px] border border-chip bg-white px-[12px] text-[14px] font-semibold text-ink disabled:cursor-not-allowed disabled:opacity-50">
              {isUploading ? t('Uploading...') : draftIcon ? t('Change the picture') : t('Upload a picture')}
            </button>
            <button type="button" onClick={() => setDraftIcon(null)} disabled={!draftIcon || isUploading} className="h-[40px] cursor-pointer rounded-[10px] border border-chip bg-white px-[12px] text-[14px] font-semibold text-ink disabled:cursor-not-allowed disabled:opacity-50">
              {t('No picture')}
            </button>
          </div>
        </div>
      </div>
      <WordingField
        label={t('Header (first line)')}
        max={CUSTOM_TITLE_MAX}
        english={draftTitle}
        bangla={draftTitleBn}
        hint={customTitleHint()}
        onEnglish={setDraftTitle}
        onBangla={setDraftTitleBn}
      />
      <WordingField
        label={t('Sub-header (second line)')}
        max={CUSTOM_SUBTITLE_MAX}
        english={draftSubtitle}
        bangla={draftSubtitleBn}
        hint={customSubtitleHint()}
        onEnglish={setDraftSubtitle}
        onBangla={setDraftSubtitleBn}
      />
      {/* Clear leaves the colour alone: only the picture and the four lines edited here are emptied. */}
      <div className="flex flex-wrap justify-end gap-[8px]">
        <button
          type="button"
          onClick={() => void save({ title: '', subtitle: '', titleBn: '', subtitleBn: '', color: savedColor, iconUrl: null })}
          disabled={isSaving || isUploading || !hasAnything}
          className="h-[40px] cursor-pointer rounded-[10px] border border-chip bg-white px-[14px] text-[14px] font-semibold text-ink disabled:cursor-not-allowed disabled:opacity-50"
        >
          {t('Clear')}
        </button>
        <button type="button" onClick={onClose} disabled={isSaving} className="h-[40px] cursor-pointer rounded-[10px] border border-chip bg-white px-[14px] text-[14px] font-semibold text-ink">
          {t('Cancel')}
        </button>
        <button type="submit" disabled={isSaving || isUploading} className="h-[40px] cursor-pointer rounded-[10px] bg-primary px-[16px] text-[14px] font-semibold text-white hover:bg-primary/90 disabled:bg-primary-disabled">
          {isSaving ? t('Saving...') : t('Save')}
        </button>
      </div>
    </form>
  );
}
