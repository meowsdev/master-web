'use client';

import { useState } from 'react';
import { useT } from '@/lib/i18n';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { SidePanelShell } from '@/components/modals/SidePanelShell';
import { ScheduleSection } from '@/components/modals/place-order/ScheduleSection';
import { orderErrorMessage, useOrderPlaceFields } from '@/hooks/useOrderPlaceFields';
import { showAreaNotCovered } from '@/lib/area-not-covered';
import { catalogService } from '@/services/catalog.service';
import { authService } from '@/services/auth.service';
import { orderPlacementService } from '@/services/order-placement.service';
import { useStaffPermissions } from '@/hooks/useStaffPermissions';
import { isStaffRole } from '@/lib/roles';
import { useAuthStore } from '@/store/useAuthStore';
import { useOrderHistoryStore } from '@/store/useOrderHistoryStore';
import { Order } from '@/types/order.types';
import { GuestOrderVerify } from './GuestOrderVerify';
import { FormPart } from '@/components/modals/place-order/FormPart';
import { CustomPriceField, WorkTimeField, parseCustomOrderPrice, parseWorkTime } from '@/components/super-app/admin/panels/CustomServiceSection';
import { PartnerOrderRow } from '@/components/partner-page/PartnerOrderRow';
import { usePartnerPageById } from '@/hooks/usePartners';
import { clientMissing, OrderClient, OrderForClientSection } from './OrderForClientSection';
import { CustomProblemPicture, CustomProblemSection, useCustomProblem } from './CustomProblemSection';

interface CustomOrderPanelProps {
  /** The main service whose chat is open (it starts chosen), or null when opened from a + / Place Order button. */
  mainServiceId: string | null;
  /**
   * The partner the client picked on their page (owner, 2027-01-01). The form is the same custom request as
   * ever -- nothing new is asked and nothing is skipped -- and the one difference is that the order is theirs
   * from the start, so no offer goes out looking for somebody. The services offered are narrowed to the work
   * they actually do.
   */
  partnerUserId?: string | null;
  onClose: () => void;
  onPlaced: (order: Order) => void;
}

/*
 * The one form for every custom order a client sends (the + buttons, Place Order, and the "Not in the list?" card):
 * categories as a scrolling row of chips with their icons (one is always chosen), the main services of that
 * category listed like the chat list (no prices), the problem in words, then where and when. The visit is free;
 * the partner sends a price after it, and the work goes ahead only if the client accepts that price.
 * Office staff never own an order: those who may create orders first say whom it is for (phone and name) and it is
 * placed for that client, as the same main service's custom request; other staff cannot place it at all.
 */
export function CustomOrderPanel({ mainServiceId, partnerUserId = null, onClose, onPlaced }: CustomOrderPanelProps) {
  const t = useT();
  const setUser = useAuthStore((state) => state.setUser);
  // Not signed in: the form ends with the mobile number and its OTP instead of Confirm (see GuestOrderVerify).
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const staffId = useAuthStore((state) => state.user?.id);
  const isStaff = useAuthStore((state) => isStaffRole(state.activeRole ?? state.user?.role ?? null));
  const { canCreateOrders } = useStaffPermissions();
  const isForClient = isStaff && canCreateOrders;
  const cannotOrder = isStaff && !canCreateOrders;
  const selectOrder = useOrderHistoryStore((state) => state.select);
  const queryClient = useQueryClient();
  const [client, setClient] = useState<OrderClient>({ phone: '', name: '', lookup: null });
  // Staff only, like the New order form's Custom: a price agreed with the client (empty = the partner sends it
  // after the visit) and how long the work should take, in hours (empty = no time limit given).
  const [priceText, setPriceText] = useState('');
  const [workHours, setWorkHours] = useState('');
  const price = parseCustomOrderPrice(priceText);
  const workTime = parseWorkTime(workHours);
  const staffMissing = isForClient
    ? [...clientMissing(client, { isNameOptional: true }), ...(priceText !== '' && price === null ? ['Price'] : []), ...(workTime.isOutOfRange ? ['Work time'] : [])]
    : [];
  /* Their page, for the kind they work in and the main services they are switched on for. */
  const { data: chosenPartner } = usePartnerPageById(partnerUserId);
  const limitTo = chosenPartner
    ? { kind: chosenPartner.kind, categoryIds: [...new Set(chosenPartner.skills.map((skill) => skill.categoryId))] }
    : undefined;
  // Category, main service and the problem in words: the same part as the staff's Custom order.
  const problem = useCustomProblem(mainServiceId, limitTo);
  /*
   * A digital main service is delivered online: one deadline date, no visit window and no place at all
   * (docs/digital-service.md). The kind is the one the tabs at the top of the form show, so the form follows the
   * choice at once; a chat opened from a digital service starts on that tab.
   */
  const kind = problem.serviceKind;
  const place = useOrderPlaceFields(undefined, { forSomeoneElse: isForClient, scheduleMode: kind === 'DIGITAL' ? 'deadline' : 'slot' });
  const [isSubmitting, setIsSubmitting] = useState(false);
  /*
   * A digital request has no price yet, so it starts with the booking fee an admin set, paid before the order
   * exists (owner, 2026-12-29). It is an advance: it comes off the bill the partner later agrees.
   */
  const isProblemDone = problem.isDone;
  const missing = [...staffMissing, ...problem.missing, ...place.missingFields];

  const submit = async () => {
    if (!place.values || !isProblemDone || cannotOrder) return;
    if (isForClient && missing.length > 0) return;
    setIsSubmitting(true);
    try {
      if (isForClient) {
        // The same main service's custom request as a client's own, booked for the client by phone.
        const { order } = await orderPlacementService.placeCustomOrderForClient({
          ...place.values,
          clientPhone: client.phone,
          ...(client.name.trim() ? { clientName: client.name.trim() } : {}),
          ...(price !== null ? { price } : {}),
          ...(workTime.minutes !== null ? { durationMin: workTime.minutes } : {}),
          categoryId: problem.chosenMainServiceId,
          mainServiceName: (problem.chosenMain?.name ?? 'Custom').trim().slice(0, 100),
          subServiceName: 'Custom',
          description: problem.description.trim(),
        });
        // Like the staff New order form: the order opens in the staff order list.
        if (staffId) {
          void queryClient.invalidateQueries({ queryKey: ['admin-orders', staffId] });
          selectOrder(staffId, order.id);
        }
        toast.success(`${t('Order')} #${order.referenceCode} ${t('created for')} ${client.name.trim() || client.phone}`);
        onClose();
        return;
      }
      /*
       * A custom request costs nothing to place, digital or not (owner, 2026-12-29): the work is talked over in
       * the chat first, and the money is asked for once a price is agreed. Only a digital package is paid up front.
       */
      const { order } = await catalogService.placeCustom({
        ...place.values,
        categoryId: problem.chosenMainServiceId,
        description: problem.description.trim(),
        ...(partnerUserId ? { partnerUserId } : {}),
      });
      authService.getMe().then(setUser).catch(() => undefined);
      onPlaced(order);
    } catch (error) {
      if (!showAreaNotCovered(error)) toast.error(orderErrorMessage(error));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <SidePanelShell title={t('Custom Request')} onClose={onClose}>
      <div className="pb-[24px]">
        <CustomProblemPicture problem={problem} />

        {isForClient && <OrderForClientSection client={client} onChange={setClient} place={place.state} isNameOptional />}
        {partnerUserId && !isForClient && <PartnerOrderRow partnerUserId={partnerUserId} />}

        <CustomProblemSection problem={problem} />

        {isForClient && (
          <FormPart step={1} title={t('Price')} hint={t('Optional')} isDone={price !== null}>
            <CustomPriceField value={priceText} onChange={setPriceText} isOptional />
            {priceText === '' && (
              <p className="mt-[8px] text-[12px] font-medium leading-relaxed text-muted">
                {t('With no price the order stays “price pending”: after the visit the partner sends a price in the chat, and the price is whatever the client accepts.')}
              </p>
            )}
            <WorkTimeField value={workHours} onChange={setWorkHours} />
          </FormPart>
        )}

        {/* A digital service is delivered online: no district, upazila or address, only the deadline. */}
        <ScheduleSection state={place.state} withPlace={kind !== 'DIGITAL'} />

        {cannotOrder ? (
          <p className="mt-[28px] text-center text-[13px] font-medium text-muted">{t('Your role cannot create an order. Staff cannot place an order in their own name.')}</p>
        ) : !isAuthenticated ? (
          <GuestOrderVerify isFormReady={Boolean(place.values && isProblemDone) && !isSubmitting} missingHint={missing.map((field) => t(field)).join(', ')} onVerified={submit} />
        ) : (
        <div className="mt-[28px] flex justify-center">
          <button
            type="button"
            onClick={submit}
            disabled={!place.values || !isProblemDone || isSubmitting || missing.length > 0}
            className="cursor-pointer rounded-[8px] bg-ink px-[24px] py-[12px] text-[14px] font-semibold text-white transition-colors disabled:cursor-not-allowed"
          >
            {isSubmitting ? t('Sending...') : t('Confirm Order')}
          </button>
        </div>
        )}
        {isAuthenticated && !cannotOrder && missing.length > 0 && <p className="mt-[10px] text-center text-[12px] font-medium text-muted">{t('Still needed')}: {missing.map((field) => t(field)).join(', ')}</p>}
      </div>
    </SidePanelShell>
  );
}
