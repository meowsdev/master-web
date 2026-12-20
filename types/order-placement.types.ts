import type { ServiceKind } from './catalog.types';

/**
 * Shapes of the Place Order catalog served by the backend. Hierarchy:
 * main service (category) -> sub-service ("problem") -> follow-up questions.
 * Admins own every price and every "countable" flag.
 */
export interface OrderSubService {
  id: string;
  name: string;
  nameBn?: string | null;
  /** The service's own photo; absent until an admin uploads one. */
  imageUrl?: string | null;
  basePrice: string | number;
  /** Derived by the backend from the price unit: true when the client also picks a quantity. */
  isCountable: boolean;
  maxQuantity: number;
}

export interface OrderFormOption {
  id: string;
  label: string;
  labelBn?: string | null;
  unitPrice: string | number;
  isCountable: boolean;
}

export interface OrderFormQuestion {
  id: string;
  text: string;
  textBn?: string | null;
  options: OrderFormOption[];
}

export interface OrderMainService {
  id: string;
  name: string;
  nameBn?: string | null;
  /** An emoji or an image URL. */
  iconUrl?: string | null;
  /** Which of the two kinds it is; missing on an older backend, where everything is Home & Field. */
  kind?: ServiceKind;
  services: OrderSubService[];
  questions: OrderFormQuestion[];
}

export interface OrderCatalog {
  timeSlots: string[];
  categories: OrderMainService[];
}

export interface OrderAnswer {
  questionId: string;
  optionId: string;
  count: number;
}

export interface QuoteRequest {
  /** The chosen sub-service. */
  serviceId: string;
  quantity: number;
  answers: OrderAnswer[];
}

export interface PlaceOrderRequest extends QuoteRequest {
  description?: string;
  /** Home & Field only: a digital order is delivered online and has no place (owner, 2026-12-12). */
  districtId?: number;
  upazilaId?: number;
  addressDetail?: string;
  /** YYYY-MM-DD. For a digital order this is the delivery deadline. */
  scheduledDate: string;
  /** The visit window; a digital order has none. */
  timeSlot?: string;
}

export interface PriceLine {
  label: string;
  unitPrice: number;
  count: number;
  amount: number;
}

export interface PriceQuote {
  lines: PriceLine[];
  total: number;
}
