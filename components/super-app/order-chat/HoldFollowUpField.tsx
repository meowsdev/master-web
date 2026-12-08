'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { HugeiconsIcon } from '@hugeicons/react';
import { Calendar03Icon } from '@hugeicons/core-free-icons';
import { SchedulePickerDialog } from '@/components/modals/place-order/SchedulePickerDialog';
import { orderPlacementService } from '@/services/order-placement.service';

export type HoldFollowUp = { date: string; slot: string } | null;

/** "2026-12-10" → "10 ডিসেম্বর" (English digits). */
const dayLabel = (iso: string) => new Date(`${iso}T00:00:00`).toLocaleDateString('bn-BD-u-nu-latn', { day: 'numeric', month: 'long' });

/*
 * Holding a running order asks when to follow up with the customer (owner, 2026-12-08), in the same day / time picker
 * as Tap to Schedule. The provider's follow-up is theirs to keep (a missed one lowers their ranking); the counselor sees
 * it too and steps in if it is missed. The customer never sees it.
 */
export function HoldFollowUpField({ value, onChange }: { value: HoldFollowUp; onChange: (value: HoldFollowUp) => void }) {
  const { data: catalog } = useQuery({ queryKey: ['order-catalog'], queryFn: orderPlacementService.getCatalog, staleTime: 60_000 });
  const [isPicking, setIsPicking] = useState(false);

  return (
    <div>
      <p className="text-[14px] font-semibold text-ink">কবে কাস্টমারের সাথে ফলো-আপ করবেন?</p>
      <p className="mt-[2px] text-[12px] font-medium text-muted">ওই সময়ে কাস্টমারের সাথে কথা বলতে হবে। মিস করলে র‍্যাংকিং কমবে, আর কাউন্সেলর বিষয়টা দেখবেন। কাস্টমার এই সময় দেখবেন না।</p>
      <button
        type="button"
        onClick={() => setIsPicking(true)}
        className="mt-[8px] flex h-[40px] w-full cursor-pointer items-center gap-[8px] rounded-[10px] border border-chip bg-white px-[12px] text-left text-[14px] font-semibold text-ink"
      >
        <HugeiconsIcon icon={Calendar03Icon} size={18} className="shrink-0" />
        <span className={`min-w-0 truncate ${value ? '' : 'text-muted'}`}>{value ? `${dayLabel(value.date)} · ${value.slot}` : 'দিন ও সময় বেছে নিন'}</span>
      </button>
      {isPicking && (
        <SchedulePickerDialog
          timeSlots={catalog?.timeSlots ?? []}
          initialDate={value?.date ?? ''}
          initialTimeSlot={value?.slot ?? ''}
          onClose={() => setIsPicking(false)}
          onConfirm={(date, slot) => {
            onChange({ date, slot });
            setIsPicking(false);
          }}
        />
      )}
    </div>
  );
}
