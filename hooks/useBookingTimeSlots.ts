'use client';

import { useQuery } from '@tanstack/react-query';
import { useScheduleHourSlots } from '@/hooks/useOrderScheduleChange';
import { orderPlacementService } from '@/services/order-placement.service';
import { useAuthStore } from '@/store/useAuthStore';
import { UserRole } from '@/types/auth.types';

/**
 * The windows a booking picker offers for a Home & Field order (owner, 2026-12-12).
 *
 * A customer keeps the two-hour windows they always had. The office (admin, counselor, manager, support, HR) and
 * partners (provider, technician) book hour by hour, 8 AM to 8 PM, the same hours the schedule change uses, so
 * they can give a customer an exact time. The backend accepts both (ACCEPTED_SLOTS), so nothing else changes.
 *
 * A digital order has no window at all; its picker asks for a deadline instead (docs/digital-service.md).
 */
export function useBookingTimeSlots(): string[] {
  const role = useAuthStore((state) => state.user?.role);
  const booksByHour = Boolean(role && role !== UserRole.CUSTOMER);
  const hourSlots = useScheduleHourSlots(booksByHour);
  const { data: catalog } = useQuery({
    queryKey: ['order-catalog'],
    queryFn: orderPlacementService.getCatalog,
    staleTime: 60_000,
  });
  // Until the hour windows arrive, the two-hour ones stand in rather than an empty picker.
  if (booksByHour && hourSlots.length > 0) return hourSlots;
  return catalog?.timeSlots ?? [];
}
