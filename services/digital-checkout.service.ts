import { apiClient } from '@/lib/axios';

/*
 * A digital package is paid for first, then the order exists (owner, 2026-12-29). The catalog already knows
 * what it costs, so the client pays the whole of it and only when the gateway confirms the money does the
 * backend place the order. A payment that fails or is cancelled leaves no order behind at all.
 *
 * A custom digital request does not come through here: it is placed with no payment and the money is asked for
 * once a price is agreed in the chat. A Home & Field order is untouched: placed first, paid for afterwards.
 */
export interface DigitalCartCheckout {
  kind: 'CART';
  cart: Record<string, unknown>;
}

export type DigitalCheckoutBody = DigitalCartCheckout;

export const digitalCheckoutService = {
  /** "Accept & Pay": starts the payment that accepts a digital order's price. */
  payQuote: async (quoteId: string) =>
    (await apiClient.post<{ tranId: string; gatewayUrl: string; amount: number }>(`/payment-gateway/quote/${quoteId}/pay`, {})).data,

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

/**
 * "Accept & Pay" on a digital order's price (owner, 2026-12-29): accepting and paying are one action, so the
 * client goes straight to the gateway. Nothing about the order changes until the money is in -- the backend
 * accepts the price itself, when the gateway confirms it -- so a cancelled payment leaves the order exactly as
 * it was, still being negotiated.
 */
export async function payForQuote(quoteId: string) {
  const { gatewayUrl } = await digitalCheckoutService.payQuote(quoteId);
  window.location.assign(gatewayUrl);
}
