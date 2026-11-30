'use client';

import { useQuery } from '@tanstack/react-query';
import { UNSERVED_REQUESTS_QUERY_KEY, unservedOrderRequestsService } from '@/services/unserved-order-requests.service';

/** Orders no provider could take (area not covered), newest first. Keyed by the staff member (rule 7). */
export function useUnservedRequests(staffId: string | undefined) {
  return useQuery({
    queryKey: [UNSERVED_REQUESTS_QUERY_KEY, staffId],
    queryFn: unservedOrderRequestsService.list,
    enabled: Boolean(staffId),
    refetchInterval: 30000,
  });
}

export const UNSERVED_STATUS_LABEL = {
  OPEN: { text: 'Open', className: 'text-[#b7791f]' },
  NOTIFIED: { text: 'জানানো হয়েছে', className: 'text-primary' },
  CLOSED: { text: 'Closed', className: 'text-muted' },
} as const;

export const unservedPlace = (request: { upazilaName: string | null; districtName: string | null }) =>
  [request.upazilaName, request.districtName].filter(Boolean).join(', ') || 'Unknown area';
