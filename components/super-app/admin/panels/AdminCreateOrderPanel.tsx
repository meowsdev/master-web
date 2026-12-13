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
import { ClientLookup, OrderBooker, orderPlacementService } from '@/services/order-placement.service';
import { useOrderHistoryStore } from '@/store/useOrderHistoryStore';
import { Order } from '@/types/order.types';
import { Calendar03Icon, UserIcon } from '@hugeicons/core-free-icons';
import { OrderField, fieldControlClass } from '@/components/modals/place-order/OrderField';
import { formatTaka } from '@/components/modals/place-order/format-taka';
import { FormPart } from '@/components/modals/place-order/FormPart';
import { CustomPriceField, CustomServiceForm, EMPTY_CUSTOM_SERVICE, WorkTimeField, parseCustomOrderPrice, parseWorkTime } from './CustomServiceSection';
import { CustomProblemPicture, CustomProblemSection, useCustomProblem } from '@/components/modals/catalog/CustomProblemSection';
import { EMPTY_QUOTE_ROW, QuoteItemRow, QuoteItemsEditor, quoteRowsProblem, toQuoteItems } from '../../order-chat/QuoteItemsEditor';

/** "In how many days" → the delivery deadline as a date, read in the office's own day, never a day in the past. */
export function deadlineFromDays(days: number): string {
  const date = new Date();
  date.setDate(date.getDate() + Math.max(1, days));
  const month = `${date.getMonth() + 1}`.padStart(2, '0');
  const day = `${date.getDate()}`.padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

/**
 * Existing: a service from the catalog, priced by the backend. Custom: a service typed by hand, with its price.
 * Quotation: a custom service priced line by line (parts, tools, work); the order starts with that price pending and
 * the client accepts it in the order chat (the + button's Quotation).
 */
export type OrderKind = 'EXISTING' | 'CUSTOM' | 'QUOTATION' | 'HOLD';

const apiErrorMessage = (error: unknown) => {
  const message = (error as { response?: { data?: { message?: string | string[] } } })?.response?.data?.message;
  return (Array.isArray(message) ? message[0] : message) || 'The order could not be created.';
};

/* One line under the number: a known client (details filled in), a new number, or a number that is not a client. */
export function ClientLookupNote({ lookup }: { lookup: ClientLookup }) {
  if (!lookup.found) {
<<<<<<< Updated upstream
    return <p className="mt-[8px] text-[12px] font-medium text-muted">নতুন নম্বর: অর্ডার দিলে নতুন ক্লায়েন্ট অ্যাকাউন্ট তৈরি হবে।</p>;
  }
  if (lookup.role !== 'CLIENT') {
    return <p className="mt-[8px] rounded-[8px] bg-[#fde8e8] px-[10px] py-[6px] text-[12px] font-semibold text-[#d64545]">এই নম্বরটি একজন {lookup.role.toLowerCase()}-এর, ক্লায়েন্টের না। এই নম্বরে অর্ডার দেওয়া যাবে না।</p>;
  }
  if (lookup.status !== 'ACTIVE') {
    return <p className="mt-[8px] rounded-[8px] bg-[#fde8e8] px-[10px] py-[6px] text-[12px] font-semibold text-[#d64545]">এই ক্লায়েন্ট ব্লক করা আছেন।</p>;
  }
  return (
    <p className="mt-[8px] rounded-[8px] bg-secondary px-[10px] py-[6px] text-[12px] font-semibold text-ink">
      ✓ পুরোনো ক্লায়েন্ট{lookup.name ? `: ${lookup.name}` : ''}। নাম ও ঠিকানা বসিয়ে দেওয়া হয়েছে, দরকার হলে বদলাতে পারবেন।
=======
    return <p className="mt-[8px] text-[12px] font-medium text-muted">A new number: placing the order creates a new client account.</p>;
  }
  if (lookup.role !== 'CLIENT') {
    return <p className="mt-[8px] rounded-[8px] bg-[#fde8e8] px-[10px] py-[6px] text-[12px] font-semibold text-[#d64545]">This number belongs to a {lookup.role.toLowerCase()}, not a client. No order can be placed on it.</p>;
  }
  if (lookup.status !== 'ACTIVE') {
    return <p className="mt-[8px] rounded-[8px] bg-[#fde8e8] px-[10px] py-[6px] text-[12px] font-semibold text-[#d64545]">This client is blocked.</p>;
  }
  return (
    <p className="mt-[8px] rounded-[8px] bg-secondary px-[10px] py-[6px] text-[12px] font-semibold text-ink">
      ✓ An existing client{lookup.name ? `: ${lookup.name}` : ''}. The name and address are filled in; change them if you need to.
>>>>>>> Stashed changes
    </p>
  );
}

/*
 * "New order" for the admin: an order for a client who did not order through the app. It is the same form
 * as the client's Place Order panel (service, problem, quantity, location, date), plus the client's phone
 * number. The backend prices it and matches partners by area exactly as for any order.
 *
 * `booker="partner"`: the same form for a partner's own client. The order is theirs at once (not offered to
 * anyone else). There is no number lookup: a partner must not read other people's names and addresses.
 */
export function AdminCreateOrderPanel({
  adminId,
  onClose,
  booker = 'admin',
  initialKind = 'CUSTOM',
  isSpecialist = false,
}: {
  adminId: string;
  onClose: () => void;
  booker?: OrderBooker;
  /** The + button's Quotation opens this form as a Quotation. */
  initialKind?: OrderKind;
  /**
   * A specialist's + (booker "partner"): only a Custom order, made for the partner they work under and given to
   * this specialist (the backend works both out from their account).
   */
  isSpecialist?: boolean;
}) {
  const isPartner = booker === 'partner';
  const queryClient = useQueryClient();
  const selectOrder = useOrderHistoryStore((state) => state.select);
  const [clientPhone, setClientPhone] = useState('');
  const [clientName, setClientName] = useState('');
  const [lookup, setLookup] = useState<ClientLookup | null>(null);
  // The number the latest lookup belongs to, and what it filled in (so a changed number clears only that).
  const latestPhone = useRef('');
  const autoFilled = useRef({ name: '', address: '' });

  const handlePlaced = (order: Order) => {
    if (isPartner) {
      // It is already the partner's, so it shows in their own order list.
      void queryClient.invalidateQueries({ queryKey: ['partner-assigned-orders'] });
    } else {
      void queryClient.invalidateQueries({ queryKey: ['admin-orders', adminId] });
      // Open it in the list right away, so the admin sees where it went.
      selectOrder(adminId, order.id);
    }
    toast.success(`Order #${order.referenceCode} created`);
    onClose();
  };

  // Home & Field or Digital, then the category (owner, 2026-12-12): the same two tabs as the services list.
  const problem = useCustomProblem(null);
  const state = usePlaceOrderForm({
    initialServiceId: null,
    onPlaced: handlePlaced,
    // A digital job is delivered online: one deadline date, no visit window (docs/digital-service.md). An
    // Unassigned order keeps the slot picker: that time is the follow-up call with the client, not a visit.
    scheduleMode: problem.serviceKind === 'DIGITAL' && !(initialKind === 'HOLD' && !isPartner) ? 'deadline' : 'slot',
    placeOrder: (request) =>
      orderPlacementService.placeOrderForClient(request, {
        clientPhone,
        ...(clientName.trim() ? { clientName: clientName.trim() } : {}),
      }, booker),
  });

  // No choice of kind in the form: New order is always Custom; the + button's Quotation opens it as a Quotation.
  // A specialist has those two as well (owner, 2026-12-10), but never Unassigned or a catalog order.
  const orderKind: OrderKind = isSpecialist ? (initialKind === 'QUOTATION' ? 'QUOTATION' : 'CUSTOM') : initialKind;
  const [custom, setCustom] = useState<CustomServiceForm>(EMPTY_CUSTOM_SERVICE);
  const [isPlacingCustom, setIsPlacingCustom] = useState(false);
  const isQuotation = orderKind === 'QUOTATION';
  /*
   * Unassigned (staff): the Custom form, kept with no partner and offered to nobody. It is always created as
   * Unassigned (owner, 2026-12-10): no Hold / Cancel choice here any more. Staff follow up with the client at the
   * set time, then send it to a partner (the visit's day is chosen there) or cancel it from the status box.
   */
  const isHold = orderKind === 'HOLD' && !isPartner;
  const [holdReason, setHoldReason] = useState('');
  const reasonMissing: string[] = [];
  // Custom: the client's own Custom Request form (category, service, the problem in words), plus the price.
  const isPlainCustom = orderKind === 'CUSTOM' || isHold;
  // A Quotation is a custom order too: the same card (category, service, details), with its price written as lines.
  const isCustom = isPlainCustom || isQuotation;
  const [quoteRows, setQuoteRows] = useState<QuoteItemRow[]>([EMPTY_QUOTE_ROW]);
  const [quoteNote, setQuoteNote] = useState('');
  /*
   * A digital quotation is written out, not priced line by line (owner, 2026-12-12): the work in words (it is the
   * order's description), one total, and a deadline in days. It has no place and no visit window either.
   */
  const isDigital = isCustom && problem.serviceKind === 'DIGITAL';
  const isDigitalQuote = isQuotation && isDigital;
  const [digitalTotalText, setDigitalTotalText] = useState('');
  const [digitalDaysText, setDigitalDaysText] = useState('');
  const digitalTotal = Number(digitalTotalText);
  const digitalDays = Number(digitalDaysText);
  const isDigitalTotalOk = digitalTotalText !== '' && digitalTotal >= 1;
  const isDigitalDaysOk = digitalDaysText !== '' && digitalDays >= 1 && digitalDays <= 365;
  const quoteProblem = isQuotation ? quoteRowsProblem(quoteRows) : null;
  // How long the work should take, in hours (optional); sent in minutes.
  const [workHours, setWorkHours] = useState('');
  const workTime = parseWorkTime(workHours);

  const isPhoneValid = clientPhone !== '' && isValidPhoneNumber(clientPhone);
  // A number of a partner / specialist / staff, or a blocked client: the backend refuses the order too.
  const cannotOrderFor = lookup?.found === true && (lookup.role !== 'CLIENT' || lookup.status !== 'ACTIVE');
  // A custom order is checked here: the catalog form's "problem" does not apply; place and time still do.
  // An Unassigned order's time is its follow-up with the client.
  const placeAndTimeMissing = state.missingFields
    .filter((field) => field !== 'Problem')
    .map((field) => (isHold && field === 'Date' ? 'follow-up date' : isHold && field === 'Time' ? 'follow-up time' : field));
  const customPrice = parseCustomOrderPrice(custom.price);
  // Custom: the price is optional (left empty, the partner sends it after the visit); a typed one must be valid.
<<<<<<< Updated upstream
  const badWorkTime = workTime.isOutOfRange ? ['কাজের সময়'] : [];
=======
  const badWorkTime = workTime.isOutOfRange ? ['work time'] : [];
>>>>>>> Stashed changes
  // A digital order is checked first: it has no place, no visit window and no work hours (owner, 2026-12-12).
  const formMissing = isDigitalQuote
    ? [...problem.missing, ...(isDigitalTotalOk ? [] : ['total price']), ...(isDigitalDaysOk ? [] : ['how many days'])]
    : isDigital
    ? [
        ...problem.missing,
        ...(custom.price !== '' && customPrice === null ? ['price'] : []),
        ...reasonMissing,
        // Unassigned keeps its follow-up day and time; every other digital order has a deadline date.
        ...(state.scheduledDate ? [] : [isHold ? 'follow-up date' : 'deadline']),
        ...(isHold && !state.timeSlot ? ['follow-up time'] : []),
      ]
    : isPlainCustom
    ? [...problem.missing, ...(custom.price !== '' && customPrice === null ? ['price'] : []), ...badWorkTime, ...reasonMissing, ...placeAndTimeMissing]
    : isQuotation
    ? [...problem.missing, ...(quoteProblem ? ['quotation lines'] : []), ...badWorkTime, ...placeAndTimeMissing]
    : state.missingFields;
  const isSubmitting = isCustom ? isPlacingCustom : state.isSubmitting;
  const canSubmit = isPhoneValid && !cannotOrderFor && formMissing.length === 0 && !isSubmitting;
<<<<<<< Updated upstream
  const missing = [...(isPhoneValid ? [] : ['ক্লায়েন্টের নম্বর']), ...formMissing];
=======
  const missing = [...(isPhoneValid ? [] : ["the client's number"]), ...formMissing];
>>>>>>> Stashed changes

  const submitCustom = async () => {
    if (!canSubmit) return;
    // A digital order has no place at all; every other one still needs one.
    if (!isDigital && (!state.districtId || !state.upazilaId)) return;
    if (!isQuotation && !isPlainCustom && customPrice === null) return;
    setIsPlacingCustom(true);
    try {
      const fields = {
        clientPhone,
        ...(clientName.trim() ? { clientName: clientName.trim() } : {}),
        // Custom and Quotation have no sub-service of their own: the chosen main service, and the problem as details.
        mainServiceName: (problem.chosenMain?.name ?? '').trim().slice(0, 100),
        subServiceName: 'Custom',
        description: problem.description.trim(),
        // A digital order's kind comes from its main service, so it is always sent.
        ...(isDigital ? { categoryId: problem.chosenMainServiceId } : {}),
        // Unassigned: that main service's custom request (its chat tab), kept with nobody asked.
        ...(isHold
          ? {
              categoryId: problem.chosenMainServiceId,
              // Always kept, never cancelled at creation: HOLD is how the backend stores "no partner yet".
              unassignedStatus: 'HOLD' as const,
              ...(holdReason.trim().length >= 3 ? { unassignedReason: holdReason.trim().slice(0, 300) } : {}),
              followUpDate: state.scheduledDate,
              followUpSlot: state.timeSlot,
            }
          : {}),
        // A digital order is delivered online: no district, no upazila, no address (owner, 2026-12-12).
        ...(isDigital
          ? {}
          : {
              districtId: state.districtId as number,
              upazilaId: state.upazilaId as number,
              addressDetail: state.addressDetail.trim(),
            }),
        // An Unassigned order has no visit yet: its day is chosen when it is sent to a partner.
        ...(isHold
          ? {}
          : isDigitalQuote
          ? { scheduledDate: deadlineFromDays(digitalDays) }
          : { scheduledDate: state.scheduledDate, timeSlot: state.timeSlot }),
        ...(workTime.minutes !== null && !isDigitalQuote ? { durationMin: workTime.minutes } : {}),
      };
      const { order } = isQuotation
        ? await orderPlacementService.placeQuotationOrder(
            isDigitalQuote
              ? {
                  ...fields,
                  // The chosen main service decides that the order is digital; its chat tab too.
                  categoryId: problem.chosenMainServiceId,
                  // One line: the work is described in words, not priced item by item.
                  items: [{ label: 'Digital work', amount: digitalTotal }],
                }
              : { ...fields, items: toQuoteItems(quoteRows), ...(quoteNote.trim() ? { note: quoteNote.trim() } : {}) },
            booker,
          )
        : await orderPlacementService.placeCustomOrderForClient(
            {
              ...fields,
              ...(customPrice !== null ? { price: customPrice } : {}),
            },
            booker,
          );
      handlePlaced(order);
    } catch (error) {
      if (!showAreaNotCovered(error)) toast.error(apiErrorMessage(error));
    } finally {
      setIsPlacingCustom(false);
    }
  };

  /*
   * A complete number is looked up at once. A registered client's name and last place fill the form;
   * values filled for a previous number are cleared when the number changes, while anything the admin
   * typed themselves is kept.
   */
  const changePhone = (next: string) => {
    setClientPhone(next);
    latestPhone.current = next;
    setLookup(null);
    if (isPartner || !next || !isValidPhoneNumber(next)) return;
    orderPlacementService
      .lookupClient(next)
      .then((result) => {
        if (latestPhone.current !== next) return; // the number changed while this was loading
        setLookup(result);
        const filled = autoFilled.current;
        const isClient = result.found && result.role === 'CLIENT';

        const name = isClient ? (result.name ?? '') : '';
        setClientName((current) => (current.trim() === '' || current === filled.name ? name : current));
        filled.name = name;

        const address = isClient ? (result.addressDetail ?? '') : '';
        if (state.addressDetail.trim() === '' || state.addressDetail === filled.address) state.setAddressDetail(address);
        filled.address = address;

        if (isClient && result.districtId && result.upazilaId) {
          state.selectDistrict(result.districtId);
          state.setUpazilaId(result.upazilaId);
        }
      })
      .catch(() => undefined); // only a convenience: the admin can still fill everything in by hand
  };

  return (
    <SidePanelShell title={isQuotation ? 'Quotation' : isHold ? 'Unassigned' : 'New order'} onClose={onClose}>
      <div className="pb-[24px]">
        {isCustom ? <CustomProblemPicture problem={problem} /> : <ServiceAvatar category={state.category} subService={state.subService} />}

        <div className="mb-[8px] pt-[40px]">
          <PhoneNumberField value={clientPhone} onChange={changePhone} />
          {lookup && <ClientLookupNote lookup={lookup} />}
          {isPartner && (
            <p className="mt-[8px] text-[12px] font-medium text-muted">
              {isSpecialist
<<<<<<< Updated upstream
                ? 'অর্ডারটি আপনার পার্টনারের নামে তৈরি হবে এবং কাজটি আপনাকেই দেওয়া হবে।'
                : 'অর্ডারটি সরাসরি আপনার কাছে আসবে, অন্য কোনো পার্টনারকে পাঠানো হবে না।'}
=======
                ? "The order is created in your partner's name and the work is given to you."
                : 'The order comes straight to you and is not sent to any other partner.'}
>>>>>>> Stashed changes
            </p>
          )}
          <OrderField icon={UserIcon}>
            <input value={clientName} onChange={(event) => setClientName(event.target.value)} maxLength={100} placeholder="Client name (optional)" className={fieldControlClass} />
          </OrderField>
        </div>

        {isCustom ? (
          <>
            {/* The same card as a Custom order (owner, 2026-12-10): category, service, and the details in one box. */}
            <CustomProblemSection problem={problem} hideDescription={isDigitalQuote} />
            {/* Below the service: the price, if it is known. Empty = the partner sends it after the visit. */}
            {isPlainCustom && (
            <FormPart step={2} title="Price" hint="Optional" isDone={customPrice !== null}>
              <CustomPriceField value={custom.price} onChange={(price) => setCustom({ ...custom, price })} isOptional />
              {custom.price === '' && (
                <p className="mt-[8px] text-[12px] font-medium leading-relaxed text-muted">
<<<<<<< Updated upstream
                  দাম না দিলে অর্ডার &quot;দাম বাকি&quot; থাকবে: ভিজিটের পরে পার্টনার চ্যাটে দাম পাঠাবেন, ক্লায়েন্ট Accept করলে সেটাই দাম।
=======
                  With no price the order stays &quot;price pending&quot;: after the visit the partner sends a price in the chat, and the price is whatever the client accepts.
>>>>>>> Stashed changes
                </p>
              )}
              {/* Digital work is delivered by a deadline, not by hours on site (owner, 2026-12-12). */}
              {!isDigital && <WorkTimeField value={workHours} onChange={setWorkHours} />}
            </FormPart>
            )}
            {isHold && (
              <FormPart step={3} title="Status" hint="Unassigned" isDone>
                <p className="mt-[10px] text-[12px] font-medium leading-relaxed text-muted">
<<<<<<< Updated upstream
                  অর্ডারটি <span className="font-semibold text-ink">Unassigned</span> হিসেবে থাকবে: কোনো পার্টনারকে পাঠানো হবে না, কেউ
                  নোটিফিকেশনও পাবেন না। ফলো-আপের সময়ে ক্লায়েন্টের সাথে চ্যাটে কথা বলুন; রাজি হলে + থেকে &quot;Send to a partner&quot; দিয়ে
                  ভিজিটের দিন ঠিক করে পার্টনার দিন, নয়তো স্ট্যাটাস থেকে Cancel করুন।
=======
                  The order stays <span className="font-semibold text-ink">Unassigned</span>: it is not sent to any partner and nobody gets a notification. At the follow-up time, talk to the client in the chat; if they agree, use &quot;Send to a partner&quot; from the +, set the visit day and give it to a partner, otherwise cancel it from the status.
>>>>>>> Stashed changes
                </p>
                <textarea
                  value={holdReason}
                  onChange={(event) => setHoldReason(event.target.value)}
                  maxLength={300}
                  rows={2}
<<<<<<< Updated upstream
                  placeholder="কারণ (ঐচ্ছিক), যেমন: ক্লায়েন্ট পরে সময় জানাবেন"
=======
                  placeholder="Reason (optional), for example: the client will give a time later"
>>>>>>> Stashed changes
                  className="mt-[10px] w-full resize-none rounded-[8px] border border-line p-[10px] text-[14px] outline-none focus:border-primary"
                />
              </FormPart>
            )}
          </>
        ) : (
          <ProblemSection state={state} />
        )}
        {isDigitalQuote && (
          <FormPart step={2} title="Quotation" hint="What will be done" isDone={isDigitalTotalOk && isDigitalDaysOk}>
            <h3 className="pt-[15px] text-[15px] font-semibold text-ink">Quotation: what will be done</h3>
            <p className="mb-[12px] mt-[4px] text-[12px] font-medium text-muted">
              Write as points what is included (for example: login page, shopping cart, admin panel). Not separate prices — give the total below.
            </p>
            <textarea
              value={problem.description}
              onChange={(event) => problem.setDescription(event.target.value)}
              maxLength={1000}
              rows={10}
              placeholder={'For example:\n- e-commerce website\n- login and registration pages\n- shopping cart and checkout\n- admin panel'}
              className="w-full resize-y rounded-[8px] border border-line p-[10px] text-[14px] font-medium leading-relaxed text-ink outline-none placeholder:text-muted focus:border-primary"
            />
            <div className="mt-[14px]">
              <CustomPriceField value={digitalTotalText} onChange={setDigitalTotalText} />
            </div>
            <OrderField icon={Calendar03Icon}>
              <input
                inputMode="numeric"
                value={digitalDaysText}
                onChange={(event) => setDigitalDaysText(event.target.value.replace(/\D/g, '').replace(/^0+/, '').slice(0, 3))}
                placeholder="In how many days the work finishes (for example 60)"
                aria-label="How many days"
                className={fieldControlClass}
              />
            </OrderField>
            {isDigitalDaysOk && (
              <p className="mt-[6px] text-[12px] font-medium text-muted">Delivery deadline: {deadlineFromDays(digitalDays)}</p>
            )}
            <div className="mt-[16px] flex justify-between rounded-[12px] border border-line bg-surface p-[14px] text-[15px] font-semibold text-ink">
              <span>Total</span>
              <span>{formatTaka(isDigitalTotalOk ? digitalTotal : 0)}</span>
            </div>
          </FormPart>
        )}
        {isQuotation && !isDigitalQuote && (
          <FormPart step={2} title="Quotation" hint="What is needed" isDone={quoteProblem === null}>
            <h3 className="pt-[15px] text-[15px] font-semibold text-ink">Quotation: what is needed</h3>
            <p className="mb-[12px] mt-[4px] text-[12px] font-medium text-muted">Every part, tool or task, how many and at what rate.</p>
            <QuoteItemsEditor rows={quoteRows} onChange={setQuoteRows} />
            <textarea
              value={quoteNote}
              onChange={(event) => setQuoteNote(event.target.value)}
              maxLength={500}
              rows={2}
<<<<<<< Updated upstream
              placeholder="ক্লায়েন্টকে নোট (ঐচ্ছিক): যেমন ওয়ারেন্টি, কত দিনে কাজ শেষ হবে"
=======
              placeholder="A note to the client (optional): warranty, how many days the work takes"
>>>>>>> Stashed changes
              className="mt-[12px] w-full resize-none rounded-[8px] border border-line p-[10px] text-[14px] outline-none focus:border-primary"
            />
            <WorkTimeField value={workHours} onChange={setWorkHours} />
          </FormPart>
        )}
        {/* A digital quotation has no place and no visit window: the deadline in days is asked above instead. A
            digital order keeps Tap to Deadline, but has no address either. */}
        {!isDigitalQuote && (
          <ScheduleSection
            state={state}
            withPlace={!isDigital}
<<<<<<< Updated upstream
            when={isHold ? { title: 'ফলো-আপ', hint: 'কবে ক্লায়েন্টের সাথে কথা বলবেন' } : undefined}
=======
            when={isHold ? { title: 'Follow-up', hint: 'When you will talk to the client' } : undefined}
>>>>>>> Stashed changes
          />
        )}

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
            {isSubmitting ? 'Creating order...' : isQuotation ? 'Send the quotation' : isHold ? 'Keep it Unassigned' : 'Create order'}
          </button>
        </div>
        {!canSubmit && missing.length > 0 && <p className="mt-[10px] text-center text-[12px] font-medium text-muted">Still needed: {missing.join(', ')}</p>}
        {quoteProblem && <p className="mt-[6px] text-center text-[12px] font-medium text-muted">{quoteProblem}</p>}
      </div>
    </SidePanelShell>
  );
}
