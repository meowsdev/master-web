'use client';

import { HugeiconsIcon } from '@hugeicons/react';
import { ArrowDown01Icon } from '@hugeicons/core-free-icons';
import { useLocationOptions } from '@/hooks/useLocationOptions';
import { SupportDirectoryEntry } from '@/types/support-chat.types';
import { useT } from '@/lib/i18n';
import { KindFilterValue } from './member-status';

/** The Support page's place filter: district → upazila, the narrower one optional. */
export interface LocationFilterValue {
  districtId: number | null;
  upazilaId: number | null;
}

export const EMPTY_LOCATION_FILTER: LocationFilterValue = { districtId: null, upazilaId: null };

export const isLocationFilterSet = (value: LocationFilterValue) => value.districtId !== null || value.upazilaId !== null;

/**
 * Whether a member is in the chosen place (owner, 2026-12-07). A partner counts when any of their work areas is in it;
 * a client or specialist by where they live. Someone with no place saved is left out while a place is chosen.
 */
export function matchesLocation(member: SupportDirectoryEntry, value: LocationFilterValue): boolean {
  if (!isLocationFilterSet(value)) return true;
  const places: { districtId: number; upazilaId: number | null }[] = member.serviceAreas ?? (member.districtId ? [{ districtId: member.districtId, upazilaId: member.upazilaId ?? null }] : []);
  return places.some((place) => (value.upazilaId !== null ? place.upazilaId === value.upazilaId : place.districtId === value.districtId));
}

const selectClass =
  'h-[40px] w-full min-w-0 cursor-pointer appearance-none truncate rounded-[20px] pl-[12px] pr-[26px] text-[13px] font-medium outline-none disabled:cursor-default';

/*
 * The small dropdowns in the row beside the search icon (owner, 2026-12-29): the kind of partner first, where
 * Division used to be, then district and upazila. Picking a district clears the upazila under it. The clients'
 * list has no kind, so it shows two.
 */
export function SupportLocationFilter({ value, onChange, kind, onKindChange }: {
  value: LocationFilterValue;
  onChange: (value: LocationFilterValue) => void;
  /** Partners and specialists only; left out, no kind dropdown is drawn. */
  kind?: KindFilterValue;
  onKindChange?: (kind: KindFilterValue) => void;
}) {
  const t = useT();
  const { districts, upazilas } = useLocationOptions(value.districtId);
  const toId = (raw: string) => (raw ? Number(raw) : null);
  const hasKind = kind !== undefined && onKindChange !== undefined;

  return (
    <div className={`grid min-w-0 flex-1 gap-[6px] ${hasKind ? 'grid-cols-3' : 'grid-cols-2'}`}>
      {hasKind && (
        <FilterSelect
          label={t('All kinds')}
          value={kind === 'ALL' ? '' : kind}
          isSet={kind !== 'ALL'}
          options={[{ id: 'HOME', name: t('Home & Field') }, { id: 'DIGITAL', name: t('Digital') }]}
          onChange={(raw) => onKindChange((raw || 'ALL') as KindFilterValue)}
        />
      )}
      <FilterSelect
        label={t('District')}
        value={value.districtId ?? ''}
        isSet={value.districtId !== null}
        options={districts}
        onChange={(raw) => onChange({ districtId: toId(raw), upazilaId: null })}
      />
      <FilterSelect
        label={t('Upazila')}
        value={value.upazilaId ?? ''}
        isSet={value.upazilaId !== null}
        options={upazilas}
        disabled={value.districtId === null}
        onChange={(raw) => onChange({ ...value, upazilaId: toId(raw) })}
      />
    </div>
  );
}

function FilterSelect({
  label,
  value,
  isSet,
  options,
  disabled = false,
  onChange,
}: {
  label: string;
  value: string | number;
  isSet: boolean;
  options: { id: string | number; name: string }[];
  disabled?: boolean;
  onChange: (raw: string) => void;
}) {
  return (
    <label className="relative min-w-0">
      <select
        aria-label={label}
        title={label}
        value={value}
        disabled={disabled}
        onChange={(event) => onChange(event.target.value)}
        className={`${selectClass} ${isSet ? 'btn-outline-gradient text-ink' : 'bg-surface text-muted'}`}
        // The gradient border, thin (1px, owner 2026-12-07) instead of the button's 2px.
        style={isSet ? { borderWidth: 1 } : undefined}
      >
        <option value="">{label}</option>
        {options.map((option) => (
          <option key={option.id} value={option.id}>
            {option.name}
          </option>
        ))}
      </select>
      <HugeiconsIcon icon={ArrowDown01Icon} size={14} strokeWidth={2} className="pointer-events-none absolute right-[10px] top-1/2 -translate-y-1/2 text-muted" />
    </label>
  );
}
