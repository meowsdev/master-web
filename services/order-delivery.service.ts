import { apiClient } from '@/lib/axios';

/** One handover of the finished digital work. `link` is null while the client still owes money. */
export interface OrderDeliveryItem {
  id: string;
  note?: string | null;
  createdAt: string;
  isMine: boolean;
  link: string | null;
}

export interface OrderDeliveryList {
  /** True only for the client of an unpaid order: the links are hidden until the payment is complete. */
  isLocked: boolean;
  dueAmount: number;
  canAdd: boolean;
  /** The work is delivered and paid for, and waits for the client to say it is good. Missing on an older backend. */
  isAwaitingAcceptance?: boolean;
  /** Only the client of such an order: nobody accepts their own work. */
  canAccept?: boolean;
  /** When no answer starts counting as yes (three days after the handover). Null when nothing is waiting. */
  autoAcceptAt?: string | null;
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

  /** The client says the delivered work is good, which completes the order (nothing left to pay). */
  accept: async (orderId: string) => {
    const response = await apiClient.post(`/orders/${orderId}/deliveries/accept`);
    return response.data;
  },
};
