import { apiClient } from '@/lib/axios';

export type UnservedRequestStatus = 'OPEN' | 'NOTIFIED' | 'CLOSED';

/** An order no provider could take: nobody covers that area for that service yet. Staff follow up with the customer. */
export interface UnservedOrderRequest {
  id: string;
  customerUserId: string;
  customer: { name: string | null; mobileNumber: string | null };
  categoryId: string | null;
  serviceId: string | null;
  /** The service's photo, or its main service's icon (an emoji or a picture link); null or missing: none. */
  servicePicture?: string | null;
  serviceName: string;
  districtId: number;
  upazilaId: number;
  districtName: string | null;
  upazilaName: string | null;
  addressDetail: string | null;
  scheduledDate: string | null;
  timeSlot: string | null;
  description: string | null;
  lines: Array<{ label: string; amount: number; count?: number }>;
  totalAmount: number | null;
  createdByRole: 'CUSTOMER' | 'ADMIN' | 'PROVIDER';
  status: UnservedRequestStatus;
  adminNote: string | null;
  handledAt: string | null;
  createdAt: string;
}

export const UNSERVED_REQUESTS_QUERY_KEY = 'unserved-order-requests';

export const unservedOrderRequestsService = {
  list: async () => (await apiClient.get<UnservedOrderRequest[]>('/admin/unserved-order-requests')).data,
  update: async (id: string, body: { status?: UnservedRequestStatus; adminNote?: string }) =>
    (await apiClient.patch<UnservedOrderRequest>(`/admin/unserved-order-requests/${id}`, body)).data,
};
