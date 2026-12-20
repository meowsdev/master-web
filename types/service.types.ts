import type { ServiceKind } from './catalog.types';
export interface ServiceCategory {
  id: string;
  name: string;
  nameBn?: string | null;
  slug: string;
  description?: string | null;
  iconUrl?: string | null;
  isFixedPrice: boolean;
  basePrice: string | number;
  isActive: boolean;
  services?: Service[];
  _count?: {
    services?: number;
  };
  createdAt: string;
  updatedAt: string;
}

/** Partner preview computed by the backend for the client chat list. */
export interface ServicePartnerSummary {
  partnerCount: number;
  /** Best-rated partners first, capped by the backend. */
  partnerNames: string[];
  /** null while no assigned partner has been rated yet. */
  averageRating: number | null;
}

export type PriceUnit = 'FIXED' | 'PER_UNIT' | 'PER_SQFT';

export interface Service {
  id: string;
  categoryId: string;
  /** Main services only: which of the two tabs it is in (docs/digital-service.md). Missing = HOME. */
  kind?: ServiceKind;
  name: string;
  /** Bengali title shown on the public service page. */
  nameBn?: string | null;
  imageUrl?: string | null;
  /** Bullet list on the public service page ("Basic servicing", ...). */
  features?: string[];
  description?: string | null;
  isFixedPrice: boolean;
  /** FIXED = not countable; PER_UNIT / PER_SQFT = the client picks how many. */
  priceUnit?: PriceUnit;
  isPopular?: boolean;
  isFeatured?: boolean;
  orderCount?: number;
  basePrice: string | number;
  durationMin?: number | null;
  isActive: boolean;
  category?: ServiceCategory;
  partnerSummary?: ServicePartnerSummary;
  /** Set on chat-list entries built from a main service (lib/main-service.ts): id and categoryId are the main service id. */
  isMainService?: boolean;
  groupId?: string | null;
  servedCount?: number;
  createdAt: string;
  updatedAt: string;
}
