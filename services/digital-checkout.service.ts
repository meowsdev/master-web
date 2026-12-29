import { apiClient } from '@/lib/axios';

/*
 * Pay first, then the order exists (owner, 2026-12-29). A digital job is done and handed over online, so there
 * is nobody at a door to collect the money afterwards: the client pays, and only when the gateway confirms it
 * does the backend place the order. A payment that fails or is cancelled leaves no order behind at all.
 *
 * A Home & Field order is untouched: it is placed first and paid for afterwards, exactly as always.
 */
export interface DigitalCartCheckout {
  kind: 'CART';
  cart: Record<string, unknown>;
}

export interface DigitalCustomCheckout {
  kind: 'CUSTOM';
  custom: Record<string, unknown>;
}

export type DigitalCheckoutBody = DigitalCartCheckout | DigitalCustomCheckout;

export const digitalCheckoutService = {
  /** What a custom request costs to start, as an admin set it. It comes off the bill, it is not a charge. */
  bookingFee: async () => (await apiClient.get<{ amount: number }>('/payment-gateway/digital/booking-fee')).data.amount,

  /** Starts the payment and gives back the gateway's page to send the client to. */
  start: async (body: DigitalCheckoutBody) =>
    (await apiClient.post<{ tranId: string; gatewayUrl: string; amount: number }>('/payment-gateway/digital/start', body)).data,
};

/**
 * Sends the client to the gateway. The browser leaves the app here, and comes back to the order's chat with
 * `?payment=paid` once the money is in (the gateway's own return address, handled by the backend).
 */
export async function payForDigitalOrder(body: DigitalCheckoutBody) {
  const { gatewayUrl } = await digitalCheckoutService.start(body);
  window.location.assign(gatewayUrl);
}
