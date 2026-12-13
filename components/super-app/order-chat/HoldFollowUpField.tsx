'use client';

import { useState } from 'react';
import { HugeiconsIcon } from '@hugeicons/react';
import { Calendar03Icon } from '@hugeicons/core-free-icons';
import { SchedulePickerDialog } from '@/components/modals/place-order/SchedulePickerDialog';
import { useBookingTimeSlots } from '@/hooks/useBookingTimeSlots';

export type HoldFollowUp = { date: string; slot: string } | null;

/** "2026-12-10" → "10 December" (English digits). */
const dayLabel = (iso: string) => new Date(`${iso}T00:00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long' });

/*
 * Holding a running order asks when to follow up with the client (owner, 2026-12-08), in the same day / time picker
 * as Tap to Schedule. The partner's follow-up is theirs to keep (a missed one lowers their ranking); the counselor sees
 * it too and steps in if it is missed. The client never sees it.
 */
export function HoldFollowUpField({ value, onChange }: { value: HoldFollowUp; onChange: (value: HoldFollowUp) => void }) {
  // The office and partners pick the follow-up hour by hour (owner, 2026-12-12).
  const timeSlots = useBookingTimeSlots();
  const [isPicking, setIsPicking] = useState(false);

  return (
    <div>
<<<<<<< Updated upstream
      <p className="text-[14px] font-semibold text-ink">কবে ক্লায়েন্টের সাথে ফলো-আপ করবেন?</p>
      <p className="mt-[2px] text-[12px] font-medium text-muted">ওই সময়ে ক্লায়েন্টের সাথে কথা বলতে হবে। মিস করলে র‍্যাংকিং কমবে, আর কাউন্সেলর বিষয়টা দেখবেন। ক্লায়েন্ট এই সময় দেখবেন না।</p>
=======
      <p className="text-[14px] font-semibold text-ink">When will you follow up with the client?</p>
      <p className="mt-[2px] text-[12px] font-medium text-muted">You have to talk to the client at that time. Missing it lowers your ranking and a counselor takes it over. The client does not see this time.</p>
>>>>>>> Stashed changes
      <button
        type="button"
        onClick={() => setIsPicking(true)}
        className="mt-[8px] flex h-[40px] w-full cursor-pointer items-center gap-[8px] rounded-[10px] border border-chip bg-white px-[12px] text-left text-[14px] font-semibold text-ink"
      >
        <HugeiconsIcon icon={Calendar03Icon} size={18} className="shrink-0" />
        <span className={`min-w-0 truncate ${value ? '' : 'text-muted'}`}>{value ? `${dayLabel(value.date)} · ${value.slot}` : 'Choose a day and a time'}</span>
      </button>
      {isPicking && (
        <SchedulePickerDialog
          timeSlots={timeSlots}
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
