import { apiClient } from '@/lib/axios';
import {
  CatalogGroup,
  CatalogMainService,
  CatalogMainServiceDetail,
  CatalogReviewPage,
  CatalogSubServiceDetail,
  OrderQuote,
  OrderQuoteItem,
} from '@/types/catalog.types';
import { Order } from '@/types/order.types';
import { OrderAnswer, PriceQuote } from '@/types/order-placement.types';

export interface CartItemRequest {
  variantId: string;
  quantity: number;
}

/** Where and when the work is done: shared by a cart order and a custom order. */
export interface OrderPlaceFields {
  /** Home & Field only: a digital order is delivered online and has no place (owner, 2026-12-12). */
  districtId?: number;
  upazilaId?: number;
  addressDetail?: string;
  scheduledDate: string;
  timeSlot: string;
  imageUrls?: string[];
}

export interface PlaceCartRequest extends OrderPlaceFields {
  categoryId: string;
  items: CartItemRequest[];
  answers?: OrderAnswer[];
  description?: string;
}

export interface PlaceCustomRequest extends OrderPlaceFields {
  categoryId: string;
  description: string;
  /**
   * The partner the client picked themselves, on their page (owner, 2027-01-01). Given, the order is theirs
   * from the start and no offer wave goes out; the backend still refuses a partner who may not take it (their
   * side closed, the wrong kind of work, or at their due limit). Left out, the order is dispatched as always.
   *
   * Only a custom request carries one: ordering a package from a profile was taken out (owner, 2027-01-01).
   */
  partnerUserId?: string;
}

/** Public reads of the four-level catalog, plus the cart / custom order and quote calls that go with it. */
export const catalogService = {
  getGroups: async () => (await apiClient.get<CatalogGroup[]>('/catalog/groups')).data,

  getMainServices: async (groupId?: string) =>
    (await apiClient.get<CatalogMainService[]>('/catalog/main-services', { params: groupId ? { groupId } : {} })).data,

  getMainService: async (id: string) => (await apiClient.get<CatalogMainServiceDetail>(`/catalog/main-services/${id}`)).data,

  /** Staff: the same list with the reviews an admin hid (marked), to show them again. */
  getMainServiceReviewsForStaff: async (id: string, page: number) =>
    (await apiClient.get<CatalogReviewPage>(`/catalog/admin/main-services/${id}/reviews`, { params: { page } })).data,
  getMainServiceReviews: async (id: string, page: number) =>
    (await apiClient.get<CatalogReviewPage>(`/catalog/main-services/${id}/reviews`, { params: { page } })).data,

  getSubService: async (id: string) => (await apiClient.get<CatalogSubServiceDetail>(`/catalog/sub-services/${id}`)).data,

  getSubServiceReviews: async (id: string, page: number) =>
    (await apiClient.get<CatalogReviewPage>(`/catalog/sub-services/${id}/reviews`, { params: { page } })).data,

  quoteCart: async (body: { categoryId: string; items: CartItemRequest[]; answers?: OrderAnswer[] }) =>
    (await apiClient.post<PriceQuote>('/order-placement/cart/quote', body)).data,

  /** Staff: the same cart, ordered for a client by phone number (created as a client if the number is new). */
  placeCartForClient: async (body: PlaceCartRequest & { clientPhone: string; clientName?: string }) =>
    (await apiClient.post<{ order: Order; quote: PriceQuote }>('/order-placement/admin/cart', body)).data,

  placeCart: async (body: PlaceCartRequest) => (await apiClient.post<{ order: Order; quote: PriceQuote }>('/order-placement/cart', body)).data,

  placeCustom: async (body: PlaceCustomRequest) => (await apiClient.post<{ order: Order; quote: PriceQuote }>('/order-placement/custom', body)).data,

  getQuotes: async (orderId: string) => (await apiClient.get<OrderQuote[]>(`/orders/${orderId}/quotes`)).data,

  /** `deadline` (YYYY-MM-DD) is digital orders only: the new delivery deadline sent with the price. */
  sendQuote: async (orderId: string, body: { items: OrderQuoteItem[]; note?: string; deadline?: string; freeRevisions?: number }) =>
    (await apiClient.post<OrderQuote>(`/orders/${orderId}/quotes`, body)).data,

  acceptQuote: async (quoteId: string) => (await apiClient.patch<OrderQuote>(`/orders/quotes/${quoteId}/accept`)).data,

  rejectQuote: async (quoteId: string) => (await apiClient.patch<OrderQuote>(`/orders/quotes/${quoteId}/reject`)).data,
};
