'use client';

import { useState } from 'react';
import { useT } from '@/lib/i18n';
import { HugeiconsIcon } from '@hugeicons/react';
import { Calendar03Icon, CheckmarkCircle02Icon, Clock01Icon, Home01Icon, Location01Icon } from '@hugeicons/core-free-icons';
import { usePlaceOrderForm } from '@/hooks/usePlaceOrderForm';
import { useBookingTimeSlots } from '@/hooks/useBookingTimeSlots';
import { OrderField, OrderSelect, fieldControlClass } from './OrderField';
import { SchedulePickerDialog, shortSlotLabel } from './SchedulePickerDialog';
import { FormPart } from './FormPart';

/** Only the "where and when" part of a form: the Place Order form, the cart checkout and the Custom request share it. */
export type ScheduleFormState = Pick<
  ReturnType<typeof usePlaceOrderForm>,
  | 'locations'
  | 'districtId'
  | 'selectDistrict'
  | 'upazilaId'
  | 'setUpazilaId'
  | 'addressDetail'
  | 'setAddressDetail'
  | 'scheduledDate'
  | 'setScheduledDate'
  | 'timeSlot'
  | 'setTimeSlot'
> & {
  catalog?: { timeSlots: string[] };
  /**
   * 'deadline' (digital service only, docs/digital-service.md): the date is the last day the work may be delivered
   * on and no time window is asked. Anything else, and left out, is the visit day and window as always.
   */
  scheduleMode?: 'slot' | 'deadline';
};
type FormState = ScheduleFormState;

/*
 * Two parts of the form: where (district, upazila, address), then when (date and time slot, via "Tap to Schedule").
 * `when` renames the second part (an Unassigned order's follow-up time instead of the visit) or, as null, leaves it out.
 */
export function ScheduleSection({
  state,
  when,
  withPlace = true,
}: {
  state: FormState;
  when?: { title: string; hint: string } | null;
  /** A digital order is delivered online: it has no district, upazila or address at all (owner, 2026-12-12). */
  withPlace?: boolean;
}) {
  const t = useT();
  const { locations } = state;
  const isDeadline = state.scheduleMode === 'deadline';
  const isAddressDone = Boolean(state.districtId && state.upazilaId && state.addressDetail.trim());
  const isTimeDone = Boolean(state.scheduledDate && (isDeadline || state.timeSlot));

  return (
    <>
    {withPlace && (
    <FormPart step={2} title={t('Address')} hint={t('Where to come')} isDone={isAddressDone}>
      <OrderSelect
        icon={CheckmarkCircle02Icon}
        placeholder={t('District')}
        value={state.districtId}
        options={locations.districts.map((district) => ({ value: district.id, label: district.name }))}
        onChange={(value) => state.selectDistrict(value ? Number(value) : null)}
      />
      <OrderSelect
        icon={Location01Icon}
        placeholder={t('Upazila')}
        value={state.upazilaId}
        disabled={state.districtId === null}
        options={locations.upazilas.map((upazila) => ({ value: upazila.id, label: upazila.name }))}
        onChange={(value) => state.setUpazilaId(value ? Number(value) : null)}
      />
      {locations.hasUpazilaError && (
        <p className="mt-[6px] text-[12px] font-medium text-[#d64545]">
          {t('The upazila list did not load.')}{' '}
          <button type="button" onClick={() => locations.retryUpazilas()} className="cursor-pointer font-semibold underline">{t('Try again')}</button>
        </p>
      )}
      <OrderField icon={Home01Icon}>
        <input
          value={state.addressDetail}
          onChange={(event) => state.setAddressDetail(event.target.value)}
          maxLength={300}
          placeholder={t('House, road, area in detail')}
          className={fieldControlClass}
        />
      </OrderField>

    </FormPart>
    )}

    {when !== null && (
      <FormPart
        step={withPlace ? 3 : 2}
        title={when?.title ?? (isDeadline ? t('Deadline') : t('Time'))}
        hint={when?.hint ?? (isDeadline ? t('By when the work finishes') : t('Which day and what time'))}
        isDone={isTimeDone}
      >
        <ScheduleButton state={state} />
      </FormPart>
    )}
    </>
  );
}

/** "2026-11-25" → "Wed, 25 Nov", read as a calendar day (no timezone shift). */
const formatScheduleDay = (iso: string) =>
  new Date(`${iso}T00:00:00`).toLocaleDateString('en-GB', { weekday: 'short', day: '2-digit', month: 'short' });

/*
 * "Tap to Schedule": opens the date / time dialog. Once confirmed, the button shows the chosen day and
 * window, and tapping it again changes them. Pink → red like every other way into that dialog (owner,
 * 2026-12-19), so the colour of the tap matches the colour of what opens.
 */
function ScheduleButton({ state }: { state: FormState }) {
  const t = useT();
  const [isOpen, setIsOpen] = useState(false);
  // A client books in two-hour windows, the office and partners hour by hour (owner, 2026-12-12).
  const timeSlots = useBookingTimeSlots();
  const isDeadline = state.scheduleMode === 'deadline';
  const isScheduled = Boolean(state.scheduledDate && (isDeadline || state.timeSlot));
  const slot = isScheduled && !isDeadline ? shortSlotLabel(state.timeSlot) : null;

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className={`mt-[16px] flex h-[52px] w-full cursor-pointer items-center justify-center gap-[10px] rounded-[12px] border px-[16px] text-[15px] font-semibold transition-colors ${
          isScheduled ? 'gradient-frame-warm chip-soft-warm border-transparent text-ink [--frame-inset:0px]' : 'border-dashed border-brand-red/50 text-brand-red hover:bg-brand-pink/10'
        }`}
      >
        <HugeiconsIcon icon={isScheduled ? Clock01Icon : Calendar03Icon} size={20} />
        {isScheduled ? (
          <span className="truncate">
            {formatScheduleDay(state.scheduledDate)}
            {slot ? ` · ${slot.range} ${slot.period}` : ` ${t('onwards')}`}
            <span className="ml-[8px] text-[12px] font-medium text-muted underline">{t('Change')}</span>
          </span>
        ) : (
          isDeadline ? t('Tap to Deadline') : t('Tap to Schedule')
        )}
      </button>

      {isOpen && (
        <SchedulePickerDialog
          mode={isDeadline ? 'deadline' : 'slot'}
          timeSlots={timeSlots}
          initialDate={state.scheduledDate}
          initialTimeSlot={state.timeSlot}
          onClose={() => setIsOpen(false)}
          onConfirm={(date, timeSlot) => {
            state.setScheduledDate(date);
            state.setTimeSlot(timeSlot);
            setIsOpen(false);
          }}
        />
      )}
    </>
  );
}
