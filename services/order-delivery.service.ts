import { apiClient } from '@/lib/axios';

/** One handover of the finished digital work. `link` is null while the customer still owes money. */
export interface OrderDeliveryItem {
  id: string;
  note?: string | null;
  createdAt: string;
  isMine: boolean;
  link: string | null;
}

export interface OrderDeliveryList {
  /** True only for the customer of an unpaid order: the links are hidden until the payment is complete. */
  isLocked: boolean;
  dueAmount: number;
  canAdd: boolean;
  items: OrderDeliveryItem[];
}

/**
 * A digital order's finished work, handed over as a drive / document link (owner, 2026-12-12). Digital orders only;
 * a Home & Field order is finished on site and never calls this.
 */
export const orderDeliveryService = {
  list: async (orderId: string) => {
    const response = await apiClient.get<OrderDeliveryList>(`/orders/${orderId}/deliveries`);
    return response.data;
  },

  add: async (orderId: string, body: { link: string; note?: string }) => {
    const response = await apiClient.post(`/orders/${orderId}/deliveries`, body);
    return response.data;
  },
};
