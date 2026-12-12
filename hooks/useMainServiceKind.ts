'use client';

import { useQuery } from '@tanstack/react-query';
import { kindOf } from '@/components/super-app/ServiceKindTabs';
import { mainServiceToEntry } from '@/lib/main-service';
import { catalogService } from '@/services/catalog.service';
import { Service } from '@/types/service.types';
import { ServiceKind } from '@/types/catalog.types';

/**
 * Which of the two kinds of service a main service is (docs/digital-service.md). HOME while the list is still
 * loading and for anything made before the two kinds existed, so every Home & Field screen behaves as it always has.
 * Shares the chat list's cache, so this costs no extra request.
 */
export function useMainServiceKind(mainServiceId: string | null | undefined): ServiceKind {
  const { data: services = [] } = useQuery<Service[]>({
    queryKey: ['super-app-services'],
    queryFn: async () => (await catalogService.getMainServices()).map(mainServiceToEntry),
    enabled: Boolean(mainServiceId),
    staleTime: 60_000,
  });
  const entry = mainServiceId ? services.find((service) => service.id === mainServiceId) : undefined;
  return entry ? kindOf(entry) : 'HOME';
}
