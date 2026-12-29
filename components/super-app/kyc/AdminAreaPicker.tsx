'use client';

import { useState } from 'react';
import { HugeiconsIcon } from '@hugeicons/react';
import { Cancel01Icon, Location01Icon } from '@hugeicons/core-free-icons';
import { OrderSelect } from '@/components/modals/place-order/OrderField';
import { useLocationOptions } from '@/hooks/useLocationOptions';
import { useT } from '@/lib/i18n';

/** One upazila a partner travels to for work; `name` is only for the chip. */
export interface PickedArea {
  districtId: number;
  upazilaId: number;
  name?: string | null;
}

/*
 * Step 3 of the verification form as the office fills it in: pick a district, tick its upazilas, each chosen one
 * shows as a removable chip. What is ticked is held here and saved with the rest of the form.
 *
 * The partner's own form uses PartnerAreasSection instead, and that is not an oversight: those areas go through
 * the "my areas" API, which only ever writes the areas of whoever is logged in. The office is filling in someone
 * else's, so it sends them in the same payload that verifies the KYC.
 */
export function AdminAreaPicker({ areas, onChange }: { areas: PickedArea[]; onChange: (areas: PickedArea[]) => void }) {
  const t = useT();
  const [districtId, setDistrictId] = useState<number | null>(null);
  const { districts, upazilas } = useLocationOptions(districtId);
  const isChosen = (upazilaId: number) => areas.some((area) => area.upazilaId === upazilaId);
  const toggle = (upazila: { id: number; districtId: number; bnName: string; name: string }) =>
    onChange(isChosen(upazila.id) ? areas.filter((area) => area.upazilaId !== upazila.id) : [...areas, { districtId: upazila.districtId, upazilaId: upazila.id, name: upazila.name }]);

  return (
    <>
      {areas.length > 0 && (
        <div className="mt-[10px] flex flex-wrap gap-[6px]">
          {areas.map((area) => (
            <span key={area.upazilaId} className="flex items-center gap-[4px] rounded-full bg-secondary px-[10px] py-[4px] text-[12px] font-semibold text-ink">
              {area.name ?? area.upazilaId}
              <button type="button" aria-label={t('Remove')} onClick={() => onChange(areas.filter((item) => item.upazilaId !== area.upazilaId))} className="cursor-pointer">
                <HugeiconsIcon icon={Cancel01Icon} size={12} />
              </button>
            </span>
          ))}
        </div>
      )}
      <OrderSelect
        icon={Location01Icon}
        placeholder={t('Choose a district')}
        value={districtId ? String(districtId) : ''}
        options={districts.map((item) => ({ value: String(item.id), label: item.name }))}
        onChange={(value) => setDistrictId(value ? Number(value) : null)}
      />
      {districtId && (
        <div className="mt-[10px] grid max-h-[200px] grid-cols-2 gap-[6px] overflow-y-auto rounded-[10px] border border-line bg-white p-[10px]">
          {upazilas.map((upazila) => (
            <label key={upazila.id} className="flex cursor-pointer items-center gap-[6px] text-[13px] font-medium text-ink">
              <input type="checkbox" checked={isChosen(upazila.id)} onChange={() => toggle(upazila)} className="size-[16px] accent-primary" />
              {upazila.name}
            </label>
          ))}
        </div>
      )}
      {areas.length === 0 && <p className="mt-[6px] text-[12px] font-medium text-[#d64545]">{t('Choose at least one upazila.')}</p>}
    </>
  );
}
