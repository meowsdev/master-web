'use client';

import { useState } from 'react';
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
import { customerMissing, OrderCustomer, OrderForCustomerSection } from './OrderForCustomerSection';
import { CustomProblemPicture, CustomProblemSection, useCustomProblem } from './CustomProblemSection';

interface CustomOrderPanelProps {
  /** The main service whose chat is open (it starts chosen), or null when opened from a + / Place Order button. */
  mainServiceId: string | null;
  onClose: () => void;
  onPlaced: (order: Order) => void;
}

/*
 * The one form for every custom order a customer sends (the + buttons, Place Order, and the "লিস্টে নেই?" card):
 * categories as a scrolling row of chips with their icons (one is always chosen), the main services of that
 * category listed like the chat list (no prices), the problem in words, then where and when. The visit is free;
 * the provider sends a price after it, and the work goes ahead only if the customer accepts that price.
 * Office staff never own an order: those who may create orders first say whom it is for (phone and name) and it is
 * placed for that customer, as the same main service's custom request; other staff cannot place it at all.
 */
export function CustomOrderPanel({ mainServiceId, onClose, onPlaced }: CustomOrderPanelProps) {
  const setUser = useAuthStore((state) => state.setUser);
  // Not signed in: the form ends with the mobile number and its OTP instead of Confirm (see GuestOrderVerify).
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const staffId = useAuthStore((state) => state.user?.id);
  const isStaff = useAuthStore((state) => isStaffRole(state.activeRole ?? state.user?.role ?? null));
  const { canCreateOrders } = useStaffPermissions();
  const isForCustomer = isStaff && canCreateOrders;
  const cannotOrder = isStaff && !canCreateOrders;
  const selectOrder = useOrderHistoryStore((state) => state.select);
  const queryClient = useQueryClient();
  const [customer, setCustomer] = useState<OrderCustomer>({ phone: '', name: '', lookup: null });
  const place = useOrderPlaceFields(undefined, { forSomeoneElse: isForCustomer });
  // Category, main service and the problem in words: the same part as the staff's Custom order.
  const problem = useCustomProblem(mainServiceId);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const isProblemDone = problem.isDone;
  const missing = [...(isForCustomer ? customerMissing(customer) : []), ...problem.missing, ...place.missingFields];

  const submit = async () => {
    if (!place.values || !isProblemDone || cannotOrder) return;
    if (isForCustomer && missing.length > 0) return;
    setIsSubmitting(true);
    try {
      if (isForCustomer) {
        // The same main service's custom request as a customer's own, booked for the customer by phone.
        const { order } = await orderPlacementService.placeCustomOrderForCustomer({
          ...place.values,
          customerPhone: customer.phone,
          customerName: customer.name.trim(),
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
        toast.success(`Order #${order.referenceCode} created for ${customer.name.trim()}`);
        onClose();
        return;
      }
      const { order } = await catalogService.placeCustom({ ...place.values, categoryId: problem.chosenMainServiceId, description: problem.description.trim() });
      authService.getMe().then(setUser).catch(() => undefined);
      onPlaced(order);
    } catch (error) {
      if (!showAreaNotCovered(error)) toast.error(orderErrorMessage(error));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <SidePanelShell title="Custom Request" onClose={onClose}>
      <div className="pb-[24px]">
        <CustomProblemPicture problem={problem} />

        {isForCustomer && <OrderForCustomerSection customer={customer} onChange={setCustomer} place={place.state} />}

        <CustomProblemSection problem={problem} />

        <ScheduleSection state={place.state} />

        {cannotOrder ? (
          <p className="mt-[28px] text-center text-[13px] font-medium text-muted">আপনার পদে অর্ডার তৈরির অনুমতি নেই। স্টাফ নিজের নামে অর্ডার দিতে পারেন না।</p>
        ) : !isAuthenticated ? (
          <GuestOrderVerify isFormReady={Boolean(place.values && isProblemDone) && !isSubmitting} missingHint={missing.join(', ')} onVerified={submit} />
        ) : (
        <div className="mt-[28px] flex justify-center">
          <button
            type="button"
            onClick={submit}
            disabled={!place.values || !isProblemDone || isSubmitting || missing.length > 0}
            className="cursor-pointer rounded-[8px] bg-ink px-[24px] py-[12px] text-[14px] font-semibold text-white transition-colors disabled:cursor-not-allowed"
          >
            {isSubmitting ? 'Sending...' : 'Confirm Order'}
          </button>
        </div>
        )}
        {isAuthenticated && !cannotOrder && missing.length > 0 && <p className="mt-[10px] text-center text-[12px] font-medium text-muted">বাকি আছে: {missing.join(', ')}</p>}
      </div>
    </SidePanelShell>
  );
}
