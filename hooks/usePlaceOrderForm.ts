'use client';

import { useMemo, useState } from 'react';
import { translate } from '@/lib/i18n';
import { useQuery } from '@tanstack/react-query';
import { toast } from 'sonner';
import { showAreaNotCovered } from '@/lib/area-not-covered';
import { orderPlacementService } from '@/services/order-placement.service';
import { OrderAnswer, PlaceOrderRequest } from '@/types/order-placement.types';
import { Order } from '@/types/order.types';
import { useLocationOptions } from '@/hooks/useLocationOptions';

interface UsePlaceOrderFormArgs {
  initialServiceId: string | null;
  onPlaced: (order: Order) => void;
  /** Another way to place the order (the admin's, for a client by phone). Defaults to the signed-in client's. */
  placeOrder?: (request: PlaceOrderRequest) => Promise<{ order: Order }>;
  /** Where the client ordered last time (saved on their profile); the form starts filled in with it. */
  savedPlace?: SavedOrderPlace | null;
  /** 'deadline' is digital service only (docs/digital-service.md): a delivery date, no visit window. */
  scheduleMode?: 'slot' | 'deadline';
}

export interface SavedOrderPlace {
  districtId: number | null;
  upazilaId: number | null;
  addressDetail: string;
}

/** Form state for the Place Order panel. Prices come from the backend; nothing is calculated here. */
export function usePlaceOrderForm({ initialServiceId, onPlaced, placeOrder = orderPlacementService.placeOrder, savedPlace = null, scheduleMode }: UsePlaceOrderFormArgs) {
  // null = the client has not chosen yet, so the opening service (if any) applies.
  const [categoryChoice, setCategoryChoice] = useState<string | null>(null);
  const [subServiceChoice, setSubServiceChoice] = useState<string | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [description, setDescription] = useState('');
  // questionId -> chosen option and how many units it applies to
  const [answers, setAnswers] = useState<Record<string, OrderAnswer>>({});
  // A district without its upazila is half a place, so the saved one is used only when both are there.
  const hasSavedArea = Boolean(savedPlace?.districtId && savedPlace?.upazilaId);
  const [districtId, setDistrictId] = useState<number | null>(hasSavedArea ? savedPlace!.districtId : null);
  const [upazilaId, setUpazilaId] = useState<number | null>(hasSavedArea ? savedPlace!.upazilaId : null);
  const [addressDetail, setAddressDetail] = useState(savedPlace?.addressDetail ?? '');
  const [scheduledDate, setScheduledDate] = useState('');
  const [timeSlot, setTimeSlot] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const locations = useLocationOptions(districtId);

  // Public reference data, the same for every visitor, so no user id in the key.
  const { data: catalog } = useQuery({
    queryKey: ['order-catalog'],
    queryFn: orderPlacementService.getCatalog,
    staleTime: 60_000,
  });

  const openingCategoryId = catalog?.categories.find((category) =>
    category.services.some((service) => service.id === initialServiceId),
  )?.id;
  const categoryId = categoryChoice ?? openingCategoryId ?? null;
  const category = catalog?.categories.find((item) => item.id === categoryId);
  /*
   * A digital main service is delivered online (docs/digital-service.md): its date is a deadline, it has no visit
   * window and no place. The caller may force the mode (the staff forms do); otherwise the chosen service decides.
   */
  const mode: 'slot' | 'deadline' = scheduleMode ?? (category?.kind === 'DIGITAL' ? 'deadline' : 'slot');
  const isDeadline = mode === 'deadline';
  // The opening sub-service only applies while the client stays in its main service.
  const subServiceId = subServiceChoice ?? (categoryChoice === null ? initialServiceId : null);
  const subService = category?.services.find((item) => item.id === subServiceId);
  const effectiveQuantity = subService?.isCountable ? quantity : 1;
  const answerList = useMemo(() => Object.values(answers), [answers]);

  const { data: quote } = useQuery({
    queryKey: ['order-quote', subService?.id, effectiveQuantity, answerList],
    queryFn: () =>
      orderPlacementService.getQuote({ serviceId: subService!.id, quantity: effectiveQuantity, answers: answerList }),
    enabled: Boolean(subService),
    staleTime: 30_000,
    retry: false,
  });

  const selectCategory = (nextCategoryId: string) => {
    setCategoryChoice(nextCategoryId);
    setSubServiceChoice(null);
    setQuantity(1);
    setAnswers({});
  };

  const selectSubService = (nextSubServiceId: string) => {
    setSubServiceChoice(nextSubServiceId);
    setQuantity(1);
    setAnswers({});
  };

  const selectDistrict = (nextDistrictId: number | null) => {
    setDistrictId(nextDistrictId);
    setUpazilaId(null);
  };

  const setAnswer = (answer: OrderAnswer | null, questionId: string) =>
    setAnswers((previous) => {
      const next = { ...previous };
      if (answer) next[questionId] = answer;
      else delete next[questionId];
      return next;
    });

  const isReady = Boolean(
    subService && scheduledDate && (isDeadline || (districtId && upazilaId && addressDetail.trim() && timeSlot)),
  );

  // Names what is still missing, so a greyed-out Confirm button always explains itself.
  const missingFields = [
    !subService && 'Problem',
    !isDeadline && !districtId && 'District',
    !isDeadline && !upazilaId && 'Upazila',
    !isDeadline && !addressDetail.trim() && 'Address',
    !scheduledDate && (isDeadline ? 'Deadline' : 'Date'),
    !isDeadline && !timeSlot && 'Time',
  ].filter((field): field is string => Boolean(field));

  const submit = async () => {
    if (!isReady || !subService) return;
    // A digital order has no place at all; every other one must have one.
    if (!isDeadline && (!districtId || !upazilaId)) return;
    setIsSubmitting(true);
    try {
      const request: PlaceOrderRequest = {
        serviceId: subService.id,
        quantity: effectiveQuantity,
        answers: answerList,
        description: description.trim() || undefined,
        ...(isDeadline
          ? {}
          : { districtId: districtId!, upazilaId: upazilaId!, addressDetail: addressDetail.trim(), timeSlot }),
        scheduledDate,
      };
      const { order } = await placeOrder(request);
      onPlaced(order);
    } catch (error) {
      if (showAreaNotCovered(error)) return;
      const message = (error as { response?: { data?: { message?: string | string[] } } })?.response?.data?.message;
      toast.error(Array.isArray(message) ? message[0] : message || translate('Could not place the order'));
    } finally {
      setIsSubmitting(false);
    }
  };

  return {
    catalog, category, categoryId, selectCategory,
    subService, subServiceId: subService?.id ?? '', selectSubService,
    quantity: effectiveQuantity, setQuantity,
    description, setDescription,
    answers, setAnswer,
    locations, districtId, selectDistrict, upazilaId, setUpazilaId,
    addressDetail, setAddressDetail,
    scheduledDate, setScheduledDate, timeSlot, setTimeSlot, scheduleMode: mode,
    quote, isReady, missingFields, isSubmitting, submit,
  };
}
