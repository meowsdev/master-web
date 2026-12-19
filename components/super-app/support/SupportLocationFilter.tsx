'use client';

import { useQuery } from '@tanstack/react-query';
import { HugeiconsIcon } from '@hugeicons/react';
import { ArrowDown01Icon } from '@hugeicons/core-free-icons';
import { useLocationOptions } from '@/hooks/useLocationOptions';
import { locationsService } from '@/services/locations.service';
import { DistrictOption } from '@/types/location.types';
import { SupportDirectoryEntry } from '@/types/support-chat.types';
import { useT } from '@/lib/i18n';

/** The Support page's place filter: division → district → upazila, each narrower one optional. */
export interface LocationFilterValue {
  divisionId: number | null;
  districtId: number | null;
  upazilaId: number | null;
}

export const EMPTY_LOCATION_FILTER: LocationFilterValue = { divisionId: null, districtId: null, upazilaId: null };

export const isLocationFilterSet = (value: LocationFilterValue) => value.divisionId !== null || value.districtId !== null || value.upazilaId !== null;

/**
 * Whether a member is in the chosen place (owner, 2026-12-07). A partner counts when any of their work areas is in it;
 * a client or specialist by where they live. Someone with no place saved is left out while a place is chosen.
 */
export function matchesLocation(member: SupportDirectoryEntry, value: LocationFilterValue, districts: DistrictOption[]): boolean {
  if (!isLocationFilterSet(value)) return true;
  const places: { districtId: number; upazilaId: number | null }[] = member.serviceAreas ?? (member.districtId ? [{ districtId: member.districtId, upazilaId: member.upazilaId ?? null }] : []);
  const divisionOf = (districtId: number) => districts.find((district) => district.id === districtId)?.divisionId;
  return places.some((place) =>
    value.upazilaId !== null
      ? place.upazilaId === value.upazilaId
      : value.districtId !== null
        ? place.districtId === value.districtId
        : divisionOf(place.districtId) === value.divisionId,
  );
}

/** The district list (shared cache with the sign-up form), for matching a division. */
export function useDistricts() {
  return useLocationOptions(null).districts;
}

const selectClass =
  'h-[40px] w-full min-w-0 cursor-pointer appearance-none truncate rounded-[20px] pl-[12px] pr-[26px] text-[13px] font-medium outline-none disabled:cursor-default';

/* Three small dropdowns in the row beside the search icon. Picking a wider place clears the narrower ones. */
export function SupportLocationFilter({ value, onChange }: { value: LocationFilterValue; onChange: (value: LocationFilterValue) => void }) {
  const t = useT();
  const { data: divisions = [] } = useQuery({ queryKey: ['locations', 'divisions'], queryFn: locationsService.getDivisions, staleTime: Infinity });
  const { districts, upazilas } = useLocationOptions(value.districtId);
  const districtChoices = value.divisionId === null ? districts : districts.filter((district) => district.divisionId === value.divisionId);
  const toId = (raw: string) => (raw ? Number(raw) : null);

  return (
    <div className="grid min-w-0 flex-1 grid-cols-3 gap-[6px]">
      <LocationSelect
        label={t('Division')}
        value={value.divisionId}
        options={divisions}
        onChange={(raw) => onChange({ divisionId: toId(raw), districtId: null, upazilaId: null })}
      />
      <LocationSelect
        label={t('District')}
        value={value.districtId}
        options={districtChoices}
        onChange={(raw) => {
          const districtId = toId(raw);
          const divisionId = districts.find((district) => district.id === districtId)?.divisionId ?? value.divisionId;
          onChange({ divisionId: districtId === null ? value.divisionId : divisionId, districtId, upazilaId: null });
        }}
      />
      <LocationSelect
        label={t('Upazila')}
        value={value.upazilaId}
        options={upazilas}
        disabled={value.districtId === null}
        onChange={(raw) => onChange({ ...value, upazilaId: toId(raw) })}
      />
    </div>
  );
}

function LocationSelect({
  label,
  value,
  options,
  disabled = false,
  onChange,
}: {
  label: string;
  value: number | null;
  options: { id: number; name: string }[];
  disabled?: boolean;
  onChange: (raw: string) => void;
}) {
  return (
    <label className="relative min-w-0">
      <select
        aria-label={label}
        title={label}
        value={value ?? ''}
        disabled={disabled}
        onChange={(event) => onChange(event.target.value)}
        className={`${selectClass} ${value === null ? 'bg-surface text-muted' : 'btn-outline-gradient text-ink'}`}
        // The gradient border, thin (1px, owner 2026-12-07) instead of the button's 2px.
        style={value === null ? undefined : { borderWidth: 1 }}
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
