'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { CheckmarkCircle02Icon } from '@hugeicons/core-free-icons';
import { toast } from 'sonner';
import { EntityPicture } from '@/components/common/EntityPicture';
import { SidePanelShell } from '@/components/modals/SidePanelShell';
import { ScheduleSection } from '@/components/modals/place-order/ScheduleSection';
import { FormPart } from '@/components/modals/place-order/FormPart';
import { OrderSelect } from '@/components/modals/place-order/OrderField';
import { ChipRow } from '@/components/super-app/ChipRow';
import { orderErrorMessage, useOrderPlaceFields } from '@/hooks/useOrderPlaceFields';
import { showAreaNotCovered } from '@/lib/area-not-covered';
import { catalogService } from '@/services/catalog.service';
import { authService } from '@/services/auth.service';
import { useAuthStore } from '@/store/useAuthStore';
import { Order } from '@/types/order.types';
import { GuestOrderVerify } from './GuestOrderVerify';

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
  const [chosenMainServiceId, setChosenMainServiceId] = useState(mainServiceId ?? '');
  const [groupChoice, setGroupChoice] = useState<string | null>(null);
  const [description, setDescription] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { data: groups = [] } = useQuery({ queryKey: ['catalog-groups'], queryFn: catalogService.getGroups, staleTime: 60_000 });
  const { data: mainServices = [] } = useQuery({ queryKey: ['catalog-main-services-all'], queryFn: () => catalogService.getMainServices(), staleTime: 60_000 });
  // A category is always chosen: the customer's pick, else the open chat's category, else the first one.
  const groupId = groupChoice ?? mainServices.find((main) => main.id === chosenMainServiceId)?.groupId ?? groups[0]?.id ?? null;
  const mainOptions = mainServices.filter((main) => main.groupId === groupId);
  const chosenMain = mainServices.find((main) => main.id === chosenMainServiceId);
  // The picture at the top: the chosen service's icon, else the chosen category's.
  const headerPicture = (chosenMain && (chosenMain.iconUrl || chosenMain.imageUrl)) || groups.find((group) => group.id === groupId)?.iconUrl || null;

  const isProblemDone = Boolean(chosenMainServiceId && description.trim().length >= 5);
  const missing = [!chosenMainServiceId && 'সার্ভিস', description.trim().length < 5 && 'সমস্যার বর্ণনা', ...place.missingFields].filter(Boolean);

  const submit = async () => {
    if (!place.values || !isProblemDone) return;
    setIsSubmitting(true);
    try {
      const { order } = await catalogService.placeCustom({ ...place.values, categoryId: chosenMainServiceId, description: description.trim() });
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
        {/* The same 120px circle as the profile photo: the chosen category's icon, then the service's once one is picked. */}
        <div className="flex justify-center">
          <div className="flex size-[120px] shrink-0 items-center justify-center overflow-hidden rounded-full bg-surface text-[48px]">
            <EntityPicture source={headerPicture} />
          </div>
        </div>

        <FormPart step={1} title="সমস্যা" hint="কী হয়েছে" isDone={isProblemDone}>
          {/* Categories, like the sidebar filters but with their icons; scroll sideways for more. */}
          <ChipRow
            label="Categories"
            rowClassName="py-[4px]"
            activeId={groupId}
            chips={groups.map((group) => ({
              id: group.id,
              label: group.nameBn || group.name,
              // The category's own icon (uploaded in the admin's category box); a placeholder until one is set.
              icon: <EntityPicture source={group.iconUrl} />,
            }))}
            onSelect={(id) => {
              if (id === groupId) return;
              setGroupChoice(id);
              setChosenMainServiceId('');
            }}
          />

          {/* The category's main services, picked from a dropdown the same way as the district (no prices). */}
          <OrderSelect
            icon={CheckmarkCircle02Icon}
            placeholder={mainOptions.length === 0 ? 'এই ক্যাটাগরিতে এখনো কোনো সার্ভিস নেই' : 'সার্ভিস বেছে নিন'}
            value={chosenMainServiceId || null}
            options={mainOptions.map((main) => ({ value: main.id, label: main.name }))}
            onChange={(value) => setChosenMainServiceId(value ? String(value) : '')}
          />
          <textarea
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            maxLength={1000}
            rows={4}
            placeholder="সমস্যাটা বিস্তারিত লিখুন (যেমন: এসি চালু হয় কিন্তু ঠান্ডা হয় না, আউটডোর থেকে শব্দ হয়)"
            className="mt-[14px] w-full resize-none rounded-[8px] border border-line p-[10px] text-[14px] font-medium text-ink outline-none placeholder:text-muted focus:border-primary"
          />
        </FormPart>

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
