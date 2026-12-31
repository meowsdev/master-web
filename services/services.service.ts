import { apiClient } from '@/lib/axios';
import { Service, ServiceCategory } from '@/types/service.types';
import type { ServiceKind } from '@/types/catalog.types';

/**
 * What `GET /service/partners/discover` is narrowed by. The backend refuses an unknown key
 * (`forbidNonWhitelisted`), so nothing may be added here that it does not know.
 */
export interface DiscoverPartnersParams {
  latitude?: number;
  longitude?: number;
  /** Defaults to 25 on the backend. Only read when coordinates are given. */
  radiusKm?: number;
  search?: string;
  /** A sub-service: one of the skills a partner set. */
  serviceId?: string;
  /** A main service: the chips. */
  categoryId?: string;
  kind?: ServiceKind;
}

/**
 * One partner in the directory, as `GET /service/partners/discover` answers today. Sorted available
 * first, then by rating, then by distance; blocked, suspended and non-partner accounts never appear.
 *
 * **Nothing private is in here, and nothing private may be added.** The route is open to anyone, signed
 * in or not. It used to return every partner's mobile number and home addresses to a stranger; those are
 * gone (2026-12-31). A screen that needs a number asks an authenticated route for it.
 */
export interface DiscoveredPartner {
  /** Their user id: what a chat, a profile and an order are opened with. */
  userId: string;
  name: string | null;
  /** Shown instead of the name when they gave one. */
  companyName: string | null;
  profilePhoto: string | null;
  kind: ServiceKind;
  /** 0 means nobody has rated them yet, and the card says "New". */
  rating: number;
  completedOrders: number;
  /** Taking work right now. */
  isAvailable: boolean;
  /** Their app or page is open right now, so a message reaches them while they are reading it. */
  isOnline: boolean;
  /** What they do, in the order they set it: the line under their name. */
  skills: { id: string; name: string; nameBn: string | null; categoryId: string }[];
  /** Kilometres from the coordinates the caller gave, or null when they gave none. */
  distanceKm: number | null;
}

/** What a partner calls themselves wins over their own name, as every order tab shows them. */
export const discoveredPartnerName = (partner: Pick<DiscoveredPartner, 'name' | 'companyName'>) =>
  partner.companyName?.trim() || partner.name?.trim() || 'Partner';

export const servicesService = {
  getCategories: async () => {
    const response = await apiClient.get<ServiceCategory[]>('/category/all');
    return response.data;
  },

  getServices: async (
    params?: string | { categoryId?: string; search?: string; isPopular?: boolean }
  ) => {
    const queryParams =
      typeof params === 'string'
        ? { categoryId: params }
        : params || {};
    const response = await apiClient.get<Service[]>('/service/all', {
      params: queryParams,
    });
    return response.data;
  },

  getPopularServices: async () => {
    const response = await apiClient.get<Service[]>('/service/all', {
      params: { isPopular: true },
    });
    return response.data;
  },

  getServiceById: async (id: string) => {
    const response = await apiClient.get<Service>(`/service/${id}`);
    return response.data;
  },

  discoverPartners: async (params: DiscoverPartnersParams) => {
    const response = await apiClient.get<DiscoveredPartner[]>(
      '/service/partners/discover',
      { params }
    );
    return response.data;
  },
};
