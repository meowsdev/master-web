'use client';

import { useQuery } from '@tanstack/react-query';
import { apiClient } from '@/lib/axios';
import { catalogService } from '@/services/catalog.service';
import { servicesService, type DiscoverPartnersParams } from '@/services/services.service';
import type { PartnerPage } from '@/services/partner-page.service';

/** One minute: a directory of partners does not change while somebody is reading it. */
const DIRECTORY_FRESH_MS = 60_000;

/**
 * The partner directory, narrowed by whatever is picked: the services list's Partners side, and the same
 * answer the app's Partners toggle shows (owner, 2027-01-01). `kind` is the Home & Field / Digital tab,
 * so both kinds are asked for now, not digital alone.
 */
export function usePartnerDirectory(filters: DiscoverPartnersParams, enabled: boolean) {
  return useQuery({
    queryKey: ['partner-directory', filters],
    queryFn: () => servicesService.discoverPartners(filters),
    enabled,
    staleTime: DIRECTORY_FRESH_MS,
  });
}

/** The sub-services under one main service: what the second filter offers. */
export function useCategoryServices(categoryId?: string) {
  return useQuery({
    queryKey: ['partner-category-services', categoryId],
    queryFn: async () => {
      const detail = await catalogService.getMainService(categoryId!);
      return detail.services.map((service) => ({ id: service.id, name: service.name }));
    },
    enabled: Boolean(categoryId),
    staleTime: DIRECTORY_FRESH_MS,
  });
}

/**
 * One partner's public page, by their account id (`GET /partner-page/user/:userId`).
 *
 * The very page `/p/<username>` serves, read from inside the app: tapping a partner anywhere -- the
 * directory, the Inbox -- opens this, never a chat (owner, 2027-01-01). It records no visit, so a
 * client reading a partner from the list does not count as a click on their share link.
 */
export function usePartnerPageById(userId: string | null) {
  return useQuery({
    queryKey: ['partner-page', userId],
    queryFn: async () => (await apiClient.get<PartnerPage>(`/partner-page/user/${userId}`)).data,
    enabled: Boolean(userId),
    staleTime: 30_000,
  });
}
