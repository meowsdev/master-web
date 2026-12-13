'use client';

import { useQuery } from '@tanstack/react-query';
import { locationsService } from '@/services/locations.service';

/**
 * District list plus the upazilas of the chosen district. Public reference
 * data (identical for every visitor), so the cache keys need no user id.
 */
export function useLocationOptions(districtId: number | null) {
  /*
   * "No district chosen" is not only `null`. A district id is always a positive number, so 0, a negative or a
   * NaN (what `Number('')` and an unfilled select give) means nothing was picked. The check used to be
   * `districtId !== null`, so a 0 asked the server for the upazilas of district 0 — a 404 on every render of
   * every screen that holds a district, twice a second in the logs.
   */
  const chosenDistrictId =
    typeof districtId === 'number' && Number.isInteger(districtId) && districtId > 0
      ? districtId
      : null;

  const districtsQuery = useQuery({
    queryKey: ['locations', 'districts'],
    queryFn: locationsService.getDistricts,
    staleTime: Infinity,
  });

  const upazilasQuery = useQuery({
    queryKey: ['locations', 'upazilas', chosenDistrictId],
    queryFn: () => locationsService.getUpazilas(chosenDistrictId as number),
    enabled: chosenDistrictId !== null,
    staleTime: Infinity,
  });

  return {
    districts: districtsQuery.data ?? [],
    upazilas: chosenDistrictId === null ? [] : (upazilasQuery.data ?? []),
    isLoadingDistricts: districtsQuery.isLoading,
    isLoadingUpazilas: upazilasQuery.isFetching,
    /** The list could not be loaded (for example the server is down); the form says so and offers a retry. */
    hasUpazilaError: upazilasQuery.isError,
    retryUpazilas: () => upazilasQuery.refetch(),
  };
}
