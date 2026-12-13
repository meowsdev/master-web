'use client';

import { useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Alert02Icon, Layers01Icon, Note01Icon, Time02Icon, Wrench01Icon } from '@hugeicons/core-free-icons';
import { formatDuration, hoursTextToMinutes, sanitizeHoursInput } from '@/lib/duration';
import { FormPart } from '@/components/modals/place-order/FormPart';
import { OrderField, OrderSelect, fieldControlClass } from '@/components/modals/place-order/OrderField';
import { formatTaka } from '@/components/modals/place-order/format-taka';
import { catalogService } from '@/services/catalog.service';

/** Same bounds as the backend (AdminCustomOrderDto). */
export const MIN_CUSTOM_ORDER_PRICE = 1;
export const MAX_CUSTOM_ORDER_PRICE = 200000;

export interface CustomServiceForm {
  /** The catalog category (group) picked first; it narrows the main service list. */
  categoryId: string;
  /** The catalog main service picked from the list. */
  mainServiceId: string;
  /** The picked main service's name: this is what the backend stores on the order. */
  mainServiceName: string;
  subServiceName: string;
  description: string;
  /** Digits only, as typed. */
  price: string;
}

export const EMPTY_CUSTOM_SERVICE: CustomServiceForm = { categoryId: '', mainServiceId: '', mainServiceName: '', subServiceName: '', description: '', price: '' };

/** The typed price as a number, or null while it is empty or out of bounds. */
export const parseCustomOrderPrice = (text: string): number | null => {
  const value = Number(text);
  return text !== '' && Number.isInteger(value) && value >= MIN_CUSTOM_ORDER_PRICE && value <= MAX_CUSTOM_ORDER_PRICE ? value : null;
};

/** What is still missing in the custom service card, in the words the form uses. */
export const customServiceMissing = (form: CustomServiceForm, withPrice = true) =>
  [
    !form.categoryId && 'category',
    (!form.mainServiceId || !form.mainServiceName.trim()) && 'main service',
    !form.subServiceName.trim() && 'sub-service',
    withPrice && parseCustomOrderPrice(form.price) === null && 'price',
  ].filter((field): field is string => Boolean(field));

/*
<<<<<<< Updated upstream
 * "কাস্টম সার্ভিস": a service that is not in the catalog. The admin picks the category and the main service from
=======
 * "Custom service": a service that is not in the catalog. The admin picks the category and the main service from
>>>>>>> Stashed changes
 * the catalog, then types the sub-service, the details and the price. The order goes to every available partner in the area.
 */
export function CustomServiceSection({
  form,
  onChange,
  withPrice = true,
}: {
  form: CustomServiceForm;
  onChange: (form: CustomServiceForm) => void;
  /** false for a Quotation: its price is the quotation's lines, written below. */
  withPrice?: boolean;
}) {
  const set = (field: keyof CustomServiceForm) => (value: string) => onChange({ ...form, [field]: value });
  const { data: groups = [] } = useQuery({ queryKey: ['catalog-groups'], queryFn: catalogService.getGroups, staleTime: 60_000 });
  const { data: mainServices = [] } = useQuery({ queryKey: ['catalog-main-services-all'], queryFn: () => catalogService.getMainServices(), staleTime: 60_000 });
  const mainOptions = mainServices.filter((main) => !form.categoryId || main.groupId === form.categoryId);

  // Filled in from a quotation: only a name is known, so pick the main service with that name if there is one.
  useEffect(() => {
    if (form.mainServiceId || !form.mainServiceName.trim() || mainServices.length === 0) return;
    const name = form.mainServiceName.trim().toLowerCase();
    const match = mainServices.find((main) => main.name.trim().toLowerCase() === name);
    if (match) onChange({ ...form, mainServiceId: match.id, mainServiceName: match.name, categoryId: match.groupId ?? form.categoryId });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- runs when the list loads or the name changes
  }, [mainServices, form.mainServiceName, form.mainServiceId]);

  return (
    <FormPart
      step={1}
      title="Custom service"
      hint={withPrice ? 'Choose a category and service, write the details and the price' : 'Choose a category and service, write the details'}
      isDone={customServiceMissing(form, withPrice).length === 0}
    >
      <OrderSelect
        icon={Layers01Icon}
        placeholder="Category"
        value={form.categoryId || null}
        options={groups.map((group) => ({ value: group.id, label: group.name }))}
        onChange={(value) => onChange({ ...form, categoryId: value, mainServiceId: '', mainServiceName: '' })}
      />
      <OrderSelect
        icon={Wrench01Icon}
        placeholder="Main service"
        value={form.mainServiceId || null}
        disabled={!form.categoryId}
        options={mainOptions.map((main) => ({ value: main.id, label: main.name }))}
        onChange={(value) => {
          const main = mainServices.find((item) => item.id === value);
          onChange({ ...form, mainServiceId: main?.id ?? '', mainServiceName: (main?.name ?? '').slice(0, 100) });
        }}
      />
      <OrderField icon={Alert02Icon}>
        <input value={form.subServiceName} onChange={(event) => set('subServiceName')(event.target.value)} maxLength={200} placeholder="Sub-service (for example: generator servicing)" className={fieldControlClass} />
      </OrderField>
      <OrderField icon={Note01Icon}>
        <textarea
          value={form.description}
          onChange={(event) => set('description')(event.target.value)}
          maxLength={1000}
          rows={2}
          placeholder="Service details (optional)"
          className={`${fieldControlClass} resize-none`}
        />
      </OrderField>

      {withPrice && <CustomPriceField value={form.price} onChange={set('price')} />}
      <p className="mt-[8px] text-[12px] font-medium leading-relaxed text-muted">
<<<<<<< Updated upstream
        এই অর্ডার এলাকার সব available পার্টনারের কাছে যাবে, যে আগে নেবে সে পাবে।
=======
        This order goes to every available partner in the area, and whoever takes it first gets it.
>>>>>>> Stashed changes
      </p>
    </FormPart>
  );
}

/** Same bounds as the backend (AdminCustomOrderDto.durationMin): 15 minutes to 24 hours. */
export const MIN_ORDER_DURATION_MIN = 15;
export const MAX_ORDER_DURATION_MIN = 24 * 60;

/** The typed work time in minutes; null while empty. `isOutOfRange` when typed but outside the bounds. */
export const parseWorkTime = (hoursText: string) => {
  const minutes = hoursTextToMinutes(hoursText);
  const isOutOfRange = hoursText.trim() !== '' && (minutes === null || minutes < MIN_ORDER_DURATION_MIN || minutes > MAX_ORDER_DURATION_MIN);
  return { minutes: isOutOfRange ? null : minutes, isOutOfRange };
};

/** How long the work should take, typed in hours (optional). The partner's time to finish counts from their arrival. */
export function WorkTimeField({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const { minutes, isOutOfRange } = parseWorkTime(value);
  return (
    <>
      <OrderField icon={Time02Icon}>
        <input
          inputMode="decimal"
          value={value}
          onChange={(event) => onChange(sanitizeHoursInput(event.target.value))}
          placeholder="Work time in hours (optional), for example 3 or 1.5"
          className={fieldControlClass}
        />
      </OrderField>
      {isOutOfRange ? (
        <p className="mt-[6px] text-[12px] font-semibold text-[#d64545]">The work time has to be between 15 minutes and 24 hours.</p>
      ) : (
        minutes !== null && <p className="mt-[6px] text-[12px] font-medium text-muted">The work has to be finished within {formatDuration(minutes)} of arriving.</p>
      )}
    </>
  );
}

/** The price of a custom order: digits only, within the backend's bounds (shown in red when outside them). */
export function CustomPriceField({ value, onChange, isOptional = false }: { value: string; onChange: (value: string) => void; isOptional?: boolean }) {
  const isPriceOutOfRange = value !== '' && parseCustomOrderPrice(value) === null;
  return (
    <>
      <label htmlFor="custom-order-price" className="mt-[20px] block text-[13px] font-semibold text-ink">
        Price{isOptional && <span className="font-medium text-muted"> (optional)</span>}
      </label>
      <div className={`mt-[6px] flex items-center gap-[8px] rounded-[12px] border-2 px-[12px] py-[8px] ${isPriceOutOfRange ? 'border-[#d64545]' : 'border-primary'}`}>
        <span className="text-[22px] font-semibold text-primary">৳</span>
        <input
          id="custom-order-price"
          inputMode="numeric"
          value={value}
          onChange={(event) => onChange(event.target.value.replace(/\D/g, '').replace(/^0+/, '').slice(0, 6))}
          placeholder="0"
          className="min-w-0 flex-1 bg-transparent text-[22px] font-semibold text-ink outline-none placeholder:text-muted"
        />
      </div>
      {isPriceOutOfRange && (
        <p className="mt-[6px] text-[12px] font-semibold text-[#d64545]">
          The price has to be between {formatTaka(MIN_CUSTOM_ORDER_PRICE)} and {formatTaka(MAX_CUSTOM_ORDER_PRICE)}.
        </p>
      )}
    </>
  );
}
