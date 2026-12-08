'use client';

import { useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { showAreaNotCovered } from '@/lib/area-not-covered';
import { isValidPhoneNumber } from 'react-phone-number-input/mobile';
import { SidePanelShell } from '@/components/modals/SidePanelShell';
import { PhoneNumberField } from '@/components/modals/auth/PhoneNumberField';
import { OrderQuoteSummary } from '@/components/modals/place-order/OrderQuoteSummary';
import { ProblemSection } from '@/components/modals/place-order/ProblemSection';
import { ScheduleSection } from '@/components/modals/place-order/ScheduleSection';
import { ServiceAvatar } from '@/components/modals/place-order/ServiceAvatar';
import { usePlaceOrderForm } from '@/hooks/usePlaceOrderForm';
import { CustomerLookup, OrderBooker, orderPlacementService } from '@/services/order-placement.service';
import { useOrderHistoryStore } from '@/store/useOrderHistoryStore';
import { Order } from '@/types/order.types';
import { UserIcon } from '@hugeicons/core-free-icons';
import { OrderField, fieldControlClass } from '@/components/modals/place-order/OrderField';
import { formatTaka } from '@/components/modals/place-order/format-taka';
import { FormPart } from '@/components/modals/place-order/FormPart';
import { ChipRow } from '@/components/super-app/ChipRow';
import { CustomPriceField, CustomServiceForm, CustomServiceSection, EMPTY_CUSTOM_SERVICE, WorkTimeField, customServiceMissing, parseCustomOrderPrice, parseWorkTime } from './CustomServiceSection';
import { CustomProblemPicture, CustomProblemSection, useCustomProblem } from '@/components/modals/catalog/CustomProblemSection';
import { EMPTY_QUOTE_ROW, QuoteItemRow, QuoteItemsEditor, quoteRowsProblem, toQuoteItems } from '../../order-chat/QuoteItemsEditor';

/**
 * Existing: a service from the catalog, priced by the backend. Custom: a service typed by hand, with its price.
 * Quotation: a custom service priced line by line (parts, tools, work); the order starts with that price pending and
 * the customer accepts it in the order chat (the + button's Quotation).
 */
export type OrderKind = 'EXISTING' | 'CUSTOM' | 'QUOTATION' | 'HOLD';

const apiErrorMessage = (error: unknown) => {
  const message = (error as { response?: { data?: { message?: string | string[] } } })?.response?.data?.message;
  return (Array.isArray(message) ? message[0] : message) || 'অর্ডার তৈরি করা যায়নি।';
};

/* One line under the number: a known customer (details filled in), a new number, or a number that is not a customer. */
export function CustomerLookupNote({ lookup }: { lookup: CustomerLookup }) {
  if (!lookup.found) {
    return <p className="mt-[8px] text-[12px] font-medium text-muted">নতুন নম্বর: অর্ডার দিলে নতুন কাস্টমার অ্যাকাউন্ট তৈরি হবে।</p>;
  }
  if (lookup.role !== 'CUSTOMER') {
    return <p className="mt-[8px] rounded-[8px] bg-[#fde8e8] px-[10px] py-[6px] text-[12px] font-semibold text-[#d64545]">এই নম্বরটি একজন {lookup.role.toLowerCase()}-এর, কাস্টমারের না। এই নম্বরে অর্ডার দেওয়া যাবে না।</p>;
  }
  if (lookup.status !== 'ACTIVE') {
    return <p className="mt-[8px] rounded-[8px] bg-[#fde8e8] px-[10px] py-[6px] text-[12px] font-semibold text-[#d64545]">এই কাস্টমার ব্লক করা আছেন।</p>;
  }
  return (
    <p className="mt-[8px] rounded-[8px] bg-secondary px-[10px] py-[6px] text-[12px] font-semibold text-ink">
      ✓ পুরোনো কাস্টমার{lookup.name ? `: ${lookup.name}` : ''}। নাম ও ঠিকানা বসিয়ে দেওয়া হয়েছে, দরকার হলে বদলাতে পারবেন।
    </p>
  );
}

/*
 * "New order" for the admin: an order for a customer who did not order through the app. It is the same form
 * as the customer's Place Order panel (service, problem, quantity, location, date), plus the customer's phone
 * number. The backend prices it and matches providers by area exactly as for any order.
 *
 * `booker="provider"`: the same form for a provider's own customer. The order is theirs at once (not offered to
 * anyone else). There is no number lookup: a provider must not read other people's names and addresses.
 */
export function AdminCreateOrderPanel({
  adminId,
  onClose,
  booker = 'admin',
  initialKind = 'CUSTOM',
  isTechnician = false,
}: {
  adminId: string;
  onClose: () => void;
  booker?: OrderBooker;
  /** The + button's Quotation opens this form as a Quotation. */
  initialKind?: OrderKind;
  /**
   * A technician's + (booker "provider"): only a Custom order, made for the provider they work under and given to
   * this technician (the backend works both out from their account).
   */
  isTechnician?: boolean;
}) {
  const isProvider = booker === 'provider';
  const queryClient = useQueryClient();
  const selectOrder = useOrderHistoryStore((state) => state.select);
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [lookup, setLookup] = useState<CustomerLookup | null>(null);
  // The number the latest lookup belongs to, and what it filled in (so a changed number clears only that).
  const latestPhone = useRef('');
  const autoFilled = useRef({ name: '', address: '' });

  const handlePlaced = (order: Order) => {
    if (isProvider) {
      // It is already the provider's, so it shows in their own order list.
      void queryClient.invalidateQueries({ queryKey: ['provider-assigned-orders'] });
    } else {
      void queryClient.invalidateQueries({ queryKey: ['admin-orders', adminId] });
      // Open it in the list right away, so the admin sees where it went.
      selectOrder(adminId, order.id);
    }
    toast.success(`Order #${order.referenceCode} created`);
    onClose();
  };

  const state = usePlaceOrderForm({
    initialServiceId: null,
    onPlaced: handlePlaced,
    placeOrder: (request) =>
      orderPlacementService.placeOrderForCustomer(request, {
        customerPhone,
        ...(customerName.trim() ? { customerName: customerName.trim() } : {}),
      }, booker),
  });

  // No choice of kind in the form: New order is always Custom; the + button's Quotation opens it as a Quotation.
  const orderKind: OrderKind = isTechnician ? 'CUSTOM' : initialKind;
  const [custom, setCustom] = useState<CustomServiceForm>(EMPTY_CUSTOM_SERVICE);
  const [isPlacingCustom, setIsPlacingCustom] = useState(false);
  const isQuotation = orderKind === 'QUOTATION';
  // Unassigned (staff): the Custom form, kept with no provider and offered to nobody. Hold = staff follow up with the
  // customer at a set time, then send it to a provider (the visit's day is chosen there); Cancel = kept as cancelled.
  const isHold = orderKind === 'HOLD' && !isProvider;
  const [unassignedStatus, setUnassignedStatus] = useState<'HOLD' | 'CANCELLED'>('HOLD');
  const [holdReason, setHoldReason] = useState('');
  const isUnassignedCancel = isHold && unassignedStatus === 'CANCELLED';
  const reasonMissing = isUnassignedCancel && holdReason.trim().length < 3 ? ['বাতিলের কারণ'] : [];
  // Custom: the customer's own Custom Request form (category, service, the problem in words), plus the price.
  const isPlainCustom = orderKind === 'CUSTOM' || isHold;
  const problem = useCustomProblem(null);
  // A Quotation is a custom service too: the same card, with its price written as lines instead.
  const isCustom = isPlainCustom || isQuotation;
  const [quoteRows, setQuoteRows] = useState<QuoteItemRow[]>([EMPTY_QUOTE_ROW]);
  const [quoteNote, setQuoteNote] = useState('');
  const quoteProblem = isQuotation ? quoteRowsProblem(quoteRows) : null;
  // How long the work should take, in hours (optional); sent in minutes.
  const [workHours, setWorkHours] = useState('');
  const workTime = parseWorkTime(workHours);

  const isPhoneValid = customerPhone !== '' && isValidPhoneNumber(customerPhone);
  // A number of a provider / technician / staff, or a blocked customer: the backend refuses the order too.
  const cannotOrderFor = lookup?.found === true && (lookup.role !== 'CUSTOMER' || lookup.status !== 'ACTIVE');
  // A custom order is checked here: the catalog form's "problem" does not apply; place and time still do.
  // A cancelled Unassigned order has no time at all; a held one's time is its follow-up.
  const placeAndTimeMissing = state.missingFields
    .filter((field) => field !== 'সমস্যা' && !(isUnassignedCancel && (field === 'তারিখ' || field === 'টাইম')))
    .map((field) => (isHold && field === 'তারিখ' ? 'ফলো-আপের তারিখ' : isHold && field === 'টাইম' ? 'ফলো-আপের টাইম' : field));
  const customPrice = parseCustomOrderPrice(custom.price);
  // Custom: the price is optional (left empty, the provider sends it after the visit); a typed one must be valid.
  const badWorkTime = workTime.isOutOfRange ? ['কাজের সময়'] : [];
  const formMissing = isPlainCustom
    ? [...problem.missing, ...(custom.price !== '' && customPrice === null ? ['দাম'] : []), ...badWorkTime, ...reasonMissing, ...placeAndTimeMissing]
    : isCustom
    ? [...customServiceMissing(custom, !isQuotation), ...(quoteProblem ? ['Quotation-এর লাইন'] : []), ...badWorkTime, ...placeAndTimeMissing]
    : state.missingFields;
  const isSubmitting = isCustom ? isPlacingCustom : state.isSubmitting;
  const canSubmit = isPhoneValid && !cannotOrderFor && formMissing.length === 0 && !isSubmitting;
  const missing = [...(isPhoneValid ? [] : ['কাস্টমারের নম্বর']), ...formMissing];

  const submitCustom = async () => {
    if (!canSubmit || !state.districtId || !state.upazilaId) return;
    if (!isQuotation && !isPlainCustom && customPrice === null) return;
    setIsPlacingCustom(true);
    try {
      const fields = {
        customerPhone,
        ...(customerName.trim() ? { customerName: customerName.trim() } : {}),
        // Custom has no sub-service of its own: the chosen main service, and the problem as its details.
        ...(isPlainCustom
          ? {
              mainServiceName: (problem.chosenMain?.name ?? '').trim().slice(0, 100),
              subServiceName: 'Custom',
              description: problem.description.trim(),
              // Unassigned: that main service's custom request (its chat tab), kept with nobody asked.
              ...(isHold
                ? {
                    categoryId: problem.chosenMainServiceId,
                    unassignedStatus,
                    ...(holdReason.trim().length >= 3 ? { unassignedReason: holdReason.trim().slice(0, 300) } : {}),
                    ...(unassignedStatus === 'HOLD' ? { followUpDate: state.scheduledDate, followUpSlot: state.timeSlot } : {}),
                  }
                : {}),
            }
          : {
              mainServiceName: custom.mainServiceName.trim(),
              subServiceName: custom.subServiceName.trim(),
              ...(custom.description.trim() ? { description: custom.description.trim() } : {}),
            }),
        districtId: state.districtId,
        upazilaId: state.upazilaId,
        addressDetail: state.addressDetail.trim(),
        // An Unassigned order has no visit yet: its day is chosen when it is sent to a provider.
        ...(isHold ? {} : { scheduledDate: state.scheduledDate, timeSlot: state.timeSlot }),
        ...(workTime.minutes !== null ? { durationMin: workTime.minutes } : {}),
      };
      const { order } = isQuotation
        ? await orderPlacementService.placeQuotationOrder({ ...fields, items: toQuoteItems(quoteRows), ...(quoteNote.trim() ? { note: quoteNote.trim() } : {}) }, booker)
        : await orderPlacementService.placeCustomOrderForCustomer({ ...fields, ...(customPrice !== null ? { price: customPrice } : {}) }, booker);
      handlePlaced(order);
    } catch (error) {
      if (!showAreaNotCovered(error)) toast.error(apiErrorMessage(error));
    } finally {
      setIsPlacingCustom(false);
    }
  };

  /*
   * A complete number is looked up at once. A registered customer's name and last place fill the form;
   * values filled for a previous number are cleared when the number changes, while anything the admin
   * typed themselves is kept.
   */
  const changePhone = (next: string) => {
    setCustomerPhone(next);
    latestPhone.current = next;
    setLookup(null);
    if (isProvider || !next || !isValidPhoneNumber(next)) return;
    orderPlacementService
      .lookupCustomer(next)
      .then((result) => {
        if (latestPhone.current !== next) return; // the number changed while this was loading
        setLookup(result);
        const filled = autoFilled.current;
        const isCustomer = result.found && result.role === 'CUSTOMER';

        const name = isCustomer ? (result.name ?? '') : '';
        setCustomerName((current) => (current.trim() === '' || current === filled.name ? name : current));
        filled.name = name;

        const address = isCustomer ? (result.addressDetail ?? '') : '';
        if (state.addressDetail.trim() === '' || state.addressDetail === filled.address) state.setAddressDetail(address);
        filled.address = address;

        if (isCustomer && result.districtId && result.upazilaId) {
          state.selectDistrict(result.districtId);
          state.setUpazilaId(result.upazilaId);
        }
      })
      .catch(() => undefined); // only a convenience: the admin can still fill everything in by hand
  };

  return (
    <SidePanelShell title={isQuotation ? 'Quotation' : isHold ? 'Unassigned' : 'New order'} onClose={onClose}>
      <div className="pb-[24px]">
        {isPlainCustom ? <CustomProblemPicture problem={problem} /> : <ServiceAvatar category={isCustom ? undefined : state.category} subService={isCustom ? undefined : state.subService} />}

        <div className="mb-[8px] pt-[40px]">
          <PhoneNumberField value={customerPhone} onChange={changePhone} />
          {lookup && <CustomerLookupNote lookup={lookup} />}
          {isProvider && (
            <p className="mt-[8px] text-[12px] font-medium text-muted">
              {isTechnician
                ? 'অর্ডারটি আপনার প্রোভাইডারের নামে তৈরি হবে এবং কাজটি আপনাকেই দেওয়া হবে।'
                : 'অর্ডারটি সরাসরি আপনার কাছে আসবে, অন্য কোনো প্রোভাইডারকে পাঠানো হবে না।'}
            </p>
          )}
          <OrderField icon={UserIcon}>
            <input value={customerName} onChange={(event) => setCustomerName(event.target.value)} maxLength={100} placeholder="Customer name (optional)" className={fieldControlClass} />
          </OrderField>
        </div>

        {isPlainCustom ? (
          <>
            <CustomProblemSection problem={problem} />
            {/* Below the service: the price, if it is known. Empty = the provider sends it after the visit. */}
            <FormPart step={2} title="দাম" hint="ঐচ্ছিক" isDone={customPrice !== null}>
              <CustomPriceField value={custom.price} onChange={(price) => setCustom({ ...custom, price })} isOptional />
              {custom.price === '' && (
                <p className="mt-[8px] text-[12px] font-medium leading-relaxed text-muted">
                  দাম না দিলে অর্ডার &quot;দাম বাকি&quot; থাকবে: ভিজিটের পরে প্রোভাইডার চ্যাটে দাম পাঠাবেন, কাস্টমার Accept করলে সেটাই দাম।
                </p>
              )}
              <WorkTimeField value={workHours} onChange={setWorkHours} />
            </FormPart>
            {isHold && (
              <FormPart step={3} title="স্ট্যাটাস" hint="Hold নাকি Cancel" isDone={reasonMissing.length === 0}>
                <ChipRow
                  label="স্ট্যাটাস"
                  chips={[
                    { id: 'HOLD', label: 'Hold' },
                    { id: 'CANCELLED', label: 'Cancel' },
                  ]}
                  activeId={unassignedStatus}
                  onSelect={setUnassignedStatus}
                  rowClassName="pt-[14px]"
                />
                <p className="mt-[10px] text-[12px] font-medium leading-relaxed text-muted">
                  {isUnassignedCancel
                    ? 'অর্ডারটি Cancel হিসেবে থাকবে: কোনো প্রোভাইডারকে পাঠানো হবে না।'
                    : 'অর্ডারটি Hold-এ থাকবে: কোনো প্রোভাইডারকে পাঠানো হবে না, কেউ নোটিফিকেশনও পাবেন না। ফলো-আপের সময়ে কাস্টমারের সাথে চ্যাটে কথা বলুন; রাজি হলে + থেকে "Send to a provider" দিয়ে ভিজিটের দিন ঠিক করে প্রোভাইডার দিন।'}
                </p>
                <textarea
                  value={holdReason}
                  onChange={(event) => setHoldReason(event.target.value)}
                  maxLength={300}
                  rows={2}
                  placeholder={isUnassignedCancel ? 'বাতিলের কারণ (আবশ্যক)' : 'কারণ (ঐচ্ছিক), যেমন: কাস্টমার পরে সময় জানাবেন'}
                  className="mt-[10px] w-full resize-none rounded-[8px] border border-line p-[10px] text-[14px] outline-none focus:border-primary"
                />
              </FormPart>
            )}
          </>
        ) : isCustom ? (
          <CustomServiceSection form={custom} onChange={setCustom} withPrice={!isQuotation} />
        ) : (
          <ProblemSection state={state} />
        )}
        {isQuotation && (
          <section className="mt-[16px] rounded-[16px] border border-line bg-white p-[16px]">
            <h3 className="mb-[4px] text-[15px] font-semibold text-ink">Quotation: কী কী লাগবে</h3>
            <p className="mb-[12px] text-[12px] font-medium text-muted">প্রতিটি পার্টস, যন্ত্রপাতি বা কাজ, কেন লাগবে, পরিমাণ আর দর।</p>
            <QuoteItemsEditor rows={quoteRows} onChange={setQuoteRows} />
            <textarea
              value={quoteNote}
              onChange={(event) => setQuoteNote(event.target.value)}
              maxLength={500}
              rows={2}
              placeholder="কাস্টমারকে নোট (ঐচ্ছিক): যেমন ওয়ারেন্টি, কত দিনে কাজ শেষ হবে"
              className="mt-[12px] w-full resize-none rounded-[8px] border border-line p-[10px] text-[14px] outline-none focus:border-primary"
            />
            <WorkTimeField value={workHours} onChange={setWorkHours} />
          </section>
        )}
        <ScheduleSection state={state} when={isUnassignedCancel ? null : isHold ? { title: 'ফলো-আপ', hint: 'কবে কাস্টমারের সাথে কথা বলবেন' } : undefined} />

        {isQuotation
          ? null
          : isCustom
          ? customPrice !== null && (
              <div className="mt-[20px] flex justify-between rounded-[12px] border border-line bg-surface p-[14px] text-[15px] font-semibold text-ink">
                <span>Total</span>
                <span>{formatTaka(customPrice)}</span>
              </div>
            )
          : state.quote && <OrderQuoteSummary quote={state.quote} />}

        <div className="mt-[28px] flex justify-center">
          <button
            type="button"
            onClick={isCustom ? submitCustom : state.submit}
            disabled={!canSubmit}
            className="cursor-pointer rounded-[8px] bg-primary px-[20px] py-[8px] text-[14px] font-semibold text-white transition-colors hover:bg-primary/90 disabled:cursor-not-allowed disabled:bg-primary-disabled"
          >
            {isSubmitting ? 'Creating order...' : isQuotation ? 'Quotation পাঠান' : isHold ? (isUnassignedCancel ? 'Cancel হিসেবে রাখুন' : 'Hold-এ রাখুন') : 'Create order'}
          </button>
        </div>
        {!canSubmit && missing.length > 0 && <p className="mt-[10px] text-center text-[12px] font-medium text-muted">বাকি আছে: {missing.join(', ')}</p>}
        {quoteProblem && <p className="mt-[6px] text-center text-[12px] font-medium text-muted">{quoteProblem}</p>}
      </div>
    </SidePanelShell>
  );
}
