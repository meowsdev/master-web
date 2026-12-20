import type { ServiceKind } from '@/types/catalog.types';
import { apiClient } from '@/lib/axios';
import { shrinkImageFile } from '@/lib/image-compress';
import { PriceUnit } from '@/types/service.types';

export interface AdminPartner {
  id: string;
  companyName: string | null;
  rating: string | number;
  level: string;
  totalCompletedOrders: number;
  isAvailable: boolean;
  isBlockedForNegative: boolean;
  /** What the partner owes the platform. */
  dueAmount: number;
  kyc: { status: string } | null;
  user: { id: string; name: string | null; username: string | null; mobileNumber: string; status: string; profilePhoto: string | null };
  _count: { orders: number };
}

/** The fields an admin can set on a service. The backend validates each one. */
export interface AdminServiceInput {
  categoryId: string;
  name: string;
  nameBn?: string | null;
  description: string;
  basePrice: number;
  durationMin?: number;
  /** null clears the picture. */
  imageUrl?: string | null;
  features?: string[];
  isFixedPrice?: boolean;
  /** FIXED = not countable; PER_UNIT / PER_SQFT = countable. */
  priceUnit?: PriceUnit;
  isPopular?: boolean;
  isFeatured?: boolean;
}

/** Admin-only screens. Every call is checked by the backend's role guard; nothing here grants access. */
export const adminService = {
  createSpecialist: async (dto: { name: string; mobileNumber: string; partnerAgencyId?: string }) =>
    (await apiClient.post('/specialist-profile', dto)).data,

  assignSpecialistAgency: async (specialistId: string, partnerAgencyId: string | null) =>
    (await apiClient.patch(`/specialist-profile/${specialistId}/agency`, { partnerAgencyId })).data,

  listPartners: async () => (await apiClient.get<AdminPartner[]>('/admin/partners')).data,

  /** Upload an image file for a service or main service; returns the link to store on it. */
  uploadServicePicture: async (file: File) => {
    const form = new FormData();
    form.append('image', await shrinkImageFile(file, 'picture'));
    return (await apiClient.post<{ url: string }>('/uploads/service-pictures', form, { headers: { 'Content-Type': 'multipart/form-data' } })).data.url;
  },

  createCategory: async (dto: { name: string; nameBn?: string | null; description?: string; iconUrl?: string; groupId?: string; kind?: ServiceKind }) => (await apiClient.post<{ id: string; name: string; nameBn?: string | null }>('/category/create', dto)).data,
  /** A main service's name, the line under it, and its picture (an uploaded image link). */
  updateCategory: async (id: string, dto: { name?: string; nameBn?: string | null; description?: string; iconUrl?: string }) => (await apiClient.patch(`/category/${id}`, dto)).data,

  createService: async (dto: AdminServiceInput) => (await apiClient.post<{ id: string }>('/service/create', dto)).data,

  updateService: async (serviceId: string, dto: Partial<AdminServiceInput>) => (await apiClient.patch(`/service/${serviceId}`, dto)).data,

  /** Soft delete: the sub-service leaves the catalog; past orders keep it. */
  deleteService: async (serviceId: string) => (await apiClient.delete(`/service/${serviceId}`)).data,
};
