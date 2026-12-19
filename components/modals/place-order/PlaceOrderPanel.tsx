'use client';

import { SidePanelShell } from '@/components/modals/SidePanelShell';
import { useT } from '@/lib/i18n';
import { SavedOrderPlace, usePlaceOrderForm } from '@/hooks/usePlaceOrderForm';
import { authService } from '@/services/auth.service';
import { useAuthStore } from '@/store/useAuthStore';
import { Order } from '@/types/order.types';
import { ServiceAvatar } from './ServiceAvatar';
import { ProblemSection } from './ProblemSection';
import { ScheduleSection } from './ScheduleSection';
import { OrderQuoteSummary } from './OrderQuoteSummary';

interface PlaceOrderPanelProps {
  /** The sub-service whose chat is open, if any; otherwise the client picks from the start. */
  initialServiceId: string | null;
  onClose: () => void;
  onPlaced: (order: Order) => void;
}

/* Right-hand "Place Order" panel (replaces the old booking popup). Mounted only while open, so it always starts fresh. */
export function PlaceOrderPanel({ initialServiceId, onClose, onPlaced }: PlaceOrderPanelProps) {
  const t = useT();
  const user = useAuthStore((state) => state.user);
  const setUser = useAuthStore((state) => state.setUser);

  // The district, upazila and address of the last order are kept on the profile and fill the form again.
  const savedPlace: SavedOrderPlace | null = user
    ? {
        districtId: user.districtId ?? null,
        upazilaId: user.upazilaId ?? null,
        addressDetail: user.addresses?.find((address) => address.isDefault)?.addressText ?? '',
      }
    : null;

  const state = usePlaceOrderForm({
    initialServiceId,
    savedPlace,
    onPlaced: (order) => {
      // The backend saved this place on the profile; reloading the account lets the next form open with it.
      authService
        .getMe()
        .then(setUser)
        .catch(() => undefined);
      onPlaced(order);
    },
  });

  return (
    <SidePanelShell title={t('Place Order')} onClose={onClose}>
      <div className="pb-[24px]">
        <ServiceAvatar category={state.category} subService={state.subService} />
        <ProblemSection state={state} />
        {/* A digital main service is delivered online: no place, and Tap to Deadline instead of Tap to Schedule. */}
        <ScheduleSection state={state} withPlace={state.scheduleMode !== 'deadline'} />

        {state.quote && <OrderQuoteSummary quote={state.quote} />}

        <div className="mt-[28px] flex justify-center">
          <button
            type="button"
            onClick={state.submit}
            disabled={!state.isReady || state.isSubmitting}
            className="cursor-pointer rounded-[8px] bg-ink px-[24px] py-[12px] text-[14px] font-semibold text-white transition-colors disabled:cursor-not-allowed"
          >
            {state.isSubmitting ? t('Placing order...') : t('Confirm Order')}
          </button>
        </div>
        {!state.isReady && state.missingFields.length > 0 && (
          <p className="mt-[10px] text-center text-[12px] font-medium text-muted">{t('Still needed')}: {state.missingFields.map((field) => t(field)).join(', ')}</p>
        )}
      </div>
    </SidePanelShell>
  );
}
