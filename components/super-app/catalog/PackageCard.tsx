'use client';

import Image from 'next/image';
import { useEffect, useRef, useState } from 'react';
import { useLocalizedName, useT } from '@/lib/i18n';
import { HugeiconsIcon } from '@hugeicons/react';
import { ArrowDown01Icon, ArrowUpRight01Icon, Calendar03Icon, CheckmarkBadge01Icon, Delete02Icon, PencilEdit01Icon } from '@hugeicons/core-free-icons';
import { PublishToggle } from '@/components/super-app/admin/panels/PublishToggle';
import { CatalogSubServiceCard, CatalogVariant } from '@/types/catalog.types';
import { Skeleton } from '@/components/ui/Skeleton';

/** One package card, whether it came from the client read or the staff catalog. */
export interface PackageCardData {
  id: string;
  name: string;
  nameBn?: string | null;
  /** The package's own one-line description, under its name on the card. */
  description?: string | null;
  imageUrl?: string | null;
  /** The cheapest published option's price: what the card shows before anything is picked. */
  startsFrom: number;
  discount: number | null;
  isPublished: boolean;
  /** Admin's "Most Popular" mark: the pink pill on the card. */
  isPopular: boolean;
  /** How long the work takes, from its options; null when nobody has set it. */
  durationMin: number | null;
  /** Published options only: what a client can add. */
  variants: CatalogVariant[];
}

/**
 * A package as a client read answers it, turned into a card. Every place that draws packages from the public
 * catalog -- a main service's Services tab, a partner's page -- goes through this one mapper, so they cannot
 * drift apart.
 */
export const fromClientCard = (service: CatalogSubServiceCard): PackageCardData => ({
  id: service.id,
  name: service.name,
  nameBn: service.nameBn,
  description: service.description,
  imageUrl: service.imageUrl,
  startsFrom: service.startsFrom,
  discount: service.discount,
  isPublished: true,
  isPopular: service.isPopular,
  durationMin: durationOf(service.variants),
  variants: service.variants,
});

/** The first option that says how long the work takes (options are already sorted cheapest first). */
export const durationOf = (variants: { durationMin?: number | null }[]) => variants.find((variant) => variant.durationMin != null)?.durationMin ?? null;

export const isImageSource = (value?: string | null) => Boolean(value && /^(https?:)?\/\/|^\//.test(value));
/** "৳299.63": the cards show plain digits, as in the design. */
export const plainTaka = (amount: number) => `৳${Number(amount.toFixed(2))}`;

interface PackageCardProps {
  card: PackageCardData;
  fallbackIcon?: string | null;
  isSelected: boolean;
  onSelect: () => void;
  /** Tap to Schedule with the option picked on the card (null: the package has no real option yet). */
  onSchedule: (option: CatalogVariant | null) => void;
  staff?: { onEdit: () => void; onDelete: () => void; onPublish: (isActive: boolean) => void };
}

const iconButton = 'flex size-[30px] cursor-pointer items-center justify-center rounded-full text-ink transition-colors hover:bg-surface';

/*
 * One package, as the design asks (owner, 2026-12-30): its picture on the left, the name and the price of the picked
 * option on one line, a pill row (Most Popular, how long it takes), the package's own description, and underneath the
 * option picker — or, with a single option, what the price means — beside Tap to Schedule.
 *
 * One rule for the three kinds of package: the number top right is the price; the slot under it says how that price
 * came about and never repeats the number.
 *   several options -> a picker; the price follows what is picked
 *   one option, fixed -> "Fixed Price"
 *   one option, per unit / sqft -> the unit it is counted by
 */
export function PackageCard({ card, fallbackIcon, isSelected, onSelect, onSchedule, staff }: PackageCardProps) {
  const t = useT();
  const l = useLocalizedName();
  const displayName = l(card.name, card.nameBn);
  const options = card.variants.filter((variant) => variant.id);
  // The cheapest option is picked from the start, so the card always shows the price of something real.
  const [pickedId, setPickedId] = useState<string | null>(null);
  const picked = options.find((option) => option.id === pickedId) ?? options[0] ?? null;
  const price = picked ? Number(picked.price) : card.startsFrom;
  const original = picked?.originalPrice != null ? Number(picked.originalPrice) : null;
  const saving = original !== null && original > price ? original - price : options.length ? null : card.discount;
  const unit = picked?.priceUnit ?? 'FIXED';
  const hasChoice = options.length > 1;
  // The single option's own name says what the package covers ("All AC Types"); with several, the picker says it.
  const onlyOptionName = !hasChoice && picked ? l(picked.name, picked.nameBn) : null;
  // A countable price shows its unit beside the number only when the picker, not the line below, holds the row.
  const unitSuffix = hasChoice && unit !== 'FIXED' ? (unit === 'PER_SQFT' ? t('/sq ft') : t('/unit')) : null;

  return (
    <div className={`rounded-[14px] border border-line bg-white p-[12px] shadow-[0_1px_2px_rgba(0,0,0,0.06)] ${isSelected ? 'gradient-frame' : ''} ${card.isPublished ? '' : 'opacity-50'}`}>
      <button type="button" onClick={onSelect} aria-pressed={isSelected} className="flex w-full cursor-pointer gap-[12px] text-left">
        <span className="relative size-[92px] shrink-0 overflow-hidden rounded-[10px] bg-white">
          {isImageSource(picked?.imageUrl ?? card.imageUrl) ? (
            <Image src={(picked?.imageUrl ?? card.imageUrl)!} alt="" fill sizes="92px" unoptimized className="object-cover" />
          ) : (
            <span className="flex size-full items-center justify-center text-[30px]" aria-hidden>
              {fallbackIcon && !isImageSource(fallbackIcon) ? fallbackIcon : <Skeleton className="size-full" />}
            </span>
          )}
          {saving !== null && (
            <span className="absolute inset-x-0 bottom-0 truncate bg-primary px-[4px] text-[10px] font-bold leading-[16px] text-white">
              {Math.round(saving)} {t('BDT OFF')}
            </span>
          )}
        </span>

        <span className="flex min-w-0 flex-1 flex-col gap-[6px]">
          <span className="flex items-start justify-between gap-[8px]">
            <span className="line-clamp-2 min-w-0 flex-1 text-[15px] font-semibold leading-snug tracking-[-0.2px] text-ink">{displayName}</span>
            {/* The price wears the warm accent, as on the design, so the name stays the card's quiet lead. */}
            <span className="flex shrink-0 flex-col items-end leading-tight">
              <span className="text-[15px] font-bold text-brand-red">
                {plainTaka(price)}
                {unitSuffix && <span className="text-[11px] font-semibold text-muted"> {unitSuffix}</span>}
              </span>
              {original !== null && original > price && <span className="text-[11px] text-muted line-through">{plainTaka(original)}</span>}
            </span>
          </span>

          {(card.isPopular || onlyOptionName || card.durationMin !== null) && (
            <span className="flex flex-wrap items-center gap-[6px] text-[12px]">
              {card.isPopular ? (
                <span className="rounded-full bg-brand-pink/15 px-[8px] py-[2px] font-semibold text-brand-red">{t('Most Popular')}</span>
              ) : (
                onlyOptionName && <span className="truncate rounded-full bg-surface px-[8px] py-[2px] font-medium text-muted">{onlyOptionName}</span>
              )}
              {card.durationMin !== null && <span className="text-muted">{card.isPopular || onlyOptionName ? '· ' : ''}{card.durationMin} {t('min')}</span>}
            </span>
          )}

          {card.description && <span className="line-clamp-2 text-[13px] font-normal leading-relaxed text-muted">{card.description}</span>}
        </span>
      </button>

      <div className="mt-[12px] flex items-center justify-between gap-[8px]">
        {hasChoice ? (
          <OptionPicker options={options} picked={picked!} onPick={(option) => setPickedId(option.id)} />
        ) : (
          <span className="flex min-w-0 items-center gap-[6px] text-[12px] font-medium text-muted">
            <HugeiconsIcon icon={unit === 'FIXED' ? CheckmarkBadge01Icon : ArrowUpRight01Icon} size={16} strokeWidth={1.6} className="shrink-0" />
            <span className="truncate">{unit === 'FIXED' ? t('Fixed Price') : unit === 'PER_SQFT' ? t('Price per sqft') : t('Price per unit')}</span>
          </span>
        )}

        {/* The design's own quiet outline here, not the warm frame (owner, 2026-12-30): a hairline and ink text. */}
        <button
          type="button"
          onClick={() => onSchedule(picked)}
          className="flex h-[34px] shrink-0 cursor-pointer items-center gap-[6px] rounded-[10px] border border-line bg-white px-[12px] text-[12px] font-semibold text-ink transition-colors hover:bg-surface"
        >
          <HugeiconsIcon icon={Calendar03Icon} size={16} strokeWidth={1.6} />
          {t('Tap to Schedule')}
        </button>
      </div>

      {staff && (
        <div className="mt-[10px] flex items-center justify-end gap-[12px] border-t border-line pt-[8px]">
          <PublishToggle isPublished={card.isPublished} onChange={staff.onPublish} />
          <button type="button" aria-label={`${t('Edit')} ${card.name}`} onClick={staff.onEdit} className={iconButton}>
            <HugeiconsIcon icon={PencilEdit01Icon} size={22} strokeWidth={1.6} />
          </button>
          <button type="button" aria-label={`${t('Delete')} ${card.name}`} onClick={staff.onDelete} className={iconButton}>
            <HugeiconsIcon icon={Delete02Icon} size={22} strokeWidth={1.6} />
          </button>
        </div>
      )}
    </div>
  );
}

/*
 * The package's options on the card itself (1 Ton, 3 Ton, 5 Ton): the picked one names the button, and picking
 * another changes the card's price. Adding to the cart still happens on Tap to Schedule or in the right-hand panel.
 */
function OptionPicker({ options, picked, onPick }: { options: CatalogVariant[]; picked: CatalogVariant; onPick: (option: CatalogVariant) => void }) {
  const t = useT();
  const l = useLocalizedName();
  const [isOpen, setIsOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  // A click anywhere else, or Escape, closes the list.
  useEffect(() => {
    if (!isOpen) return;
    const closeOnOutside = (event: MouseEvent) => {
      if (!box.current?.contains(event.target as Node)) setIsOpen(false);
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsOpen(false);
    };
    document.addEventListener('mousedown', closeOnOutside);
    document.addEventListener('keydown', closeOnEscape);
    return () => {
      document.removeEventListener('mousedown', closeOnOutside);
      document.removeEventListener('keydown', closeOnEscape);
    };
  }, [isOpen]);

  return (
    <div ref={box} className="relative min-w-0">
      <button
        type="button"
        onClick={() => setIsOpen((open) => !open)}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-label={t('Choose an option')}
        className="flex h-[34px] max-w-full cursor-pointer items-center gap-[6px] rounded-[10px] border border-line bg-white px-[12px] text-[13px] font-medium text-ink transition-colors hover:bg-surface"
      >
        <span className="truncate">{l(picked.name, picked.nameBn)}</span>
        <HugeiconsIcon icon={ArrowDown01Icon} size={16} strokeWidth={1.8} className={`shrink-0 text-muted transition-transform ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      {isOpen && (
        <ul
          role="listbox"
          className="absolute bottom-[calc(100%+6px)] left-0 z-20 max-h-[220px] min-w-[180px] overflow-y-auto rounded-[10px] border border-line bg-white py-[4px] shadow-[0_8px_24px_rgba(32,41,57,0.12)]"
        >
          {options.map((option) => {
            const isPicked = option.id === picked.id;
            return (
              <li key={option.id}>
                <button
                  type="button"
                  role="option"
                  aria-selected={isPicked}
                  onClick={() => {
                    onPick(option);
                    setIsOpen(false);
                  }}
                  className={`flex w-full cursor-pointer items-center justify-between gap-[12px] px-[12px] py-[7px] text-left text-[13px] transition-colors hover:bg-surface ${
                    isPicked ? 'bg-surface font-semibold text-ink' : 'text-ink'
                  }`}
                >
                  <span className="truncate">{l(option.name, option.nameBn)}</span>
                  <span className="shrink-0 font-semibold text-brand-red">{plainTaka(Number(option.price))}</span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
