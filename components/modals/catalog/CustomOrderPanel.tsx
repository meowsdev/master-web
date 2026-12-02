'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import { SidePanelShell } from '@/components/modals/SidePanelShell';
import { ScheduleSection } from '@/components/modals/place-order/ScheduleSection';
import { orderErrorMessage, useOrderPlaceFields } from '@/hooks/useOrderPlaceFields';
import { showAreaNotCovered } from '@/lib/area-not-covered';
import { catalogService } from '@/services/catalog.service';
import { authService } from '@/services/auth.service';
import { useAuthStore } from '@/store/useAuthStore';
import { Order } from '@/types/order.types';
import { GuestOrderVerify } from './GuestOrderVerify';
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
 */
export function CustomOrderPanel({ mainServiceId, onClose, onPlaced }: CustomOrderPanelProps) {
  const setUser = useAuthStore((state) => state.setUser);
  // Not signed in: the form ends with the mobile number and its OTP instead of Confirm (see GuestOrderVerify).
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const place = useOrderPlaceFields();
  // Category, main service and the problem in words: the same part as the staff's Custom order.
  const problem = useCustomProblem(mainServiceId);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const isProblemDone = problem.isDone;
  const missing = [...problem.missing, ...place.missingFields];

  const submit = async () => {
    if (!place.values || !isProblemDone) return;
    setIsSubmitting(true);
    try {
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

        <CustomProblemSection problem={problem} />

        <ScheduleSection state={place.state} />

        {!isAuthenticated ? (
          <GuestOrderVerify isFormReady={Boolean(place.values && isProblemDone) && !isSubmitting} missingHint={missing.join(', ')} onVerified={submit} />
        ) : (
        <div className="mt-[28px] flex justify-center">
          <button
            type="button"
            onClick={submit}
            disabled={!place.values || !isProblemDone || isSubmitting}
            className="cursor-pointer rounded-[8px] bg-primary px-[20px] py-[8px] text-[14px] font-semibold text-white transition-colors hover:bg-primary/90 disabled:cursor-not-allowed disabled:bg-primary-disabled"
          >
            {isSubmitting ? 'Sending...' : 'Confirm'}
          </button>
        </div>
        )}
        {isAuthenticated && missing.length > 0 && <p className="mt-[10px] text-center text-[12px] font-medium text-muted">বাকি আছে: {missing.join(', ')}</p>}
      </div>
    </SidePanelShell>
  );
}
