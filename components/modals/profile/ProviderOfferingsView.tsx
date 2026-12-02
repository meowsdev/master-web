'use client';

import { useMemo } from 'react';
import { useQueries } from '@tanstack/react-query';
import { useLocationOptions } from '@/hooks/useLocationOptions';
import { useProviderAreas } from '@/hooks/useProviderAreas';
import { useProviderSkills } from '@/hooks/useProviderSkills';
import { locationsService } from '@/services/locations.service';

const chipClass = 'flex h-[30px] items-center rounded-full border border-secondary bg-secondary/40 px-[12px] text-[13px] font-medium text-ink';

interface Group {
  key: string;
  title: string;
  items: { key: string; label: string }[];
}

function GroupList({ groups }: { groups: Group[] }) {
  return (
    <div className="mt-[12px] flex flex-col gap-[14px]">
      {groups.map((group) => (
        <div key={group.key} className="flex flex-col gap-[8px]">
          <span className="text-[14px] font-semibold text-ink">{group.title}</span>
          <div className="flex flex-wrap gap-[8px]">
            {group.items.map((item) => (
              <span key={item.key} className={chipClass}>
                {item.label}
              </span>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

/*
 * Read-only "Services I offer" and "Where I work" on a provider's profile view. Same data and cache keys as the
 * edit sections (ProviderSkillsSection, ProviderAreasSection), so a save there shows here at once.
 */
export function ProviderOfferingsView({ userId }: { userId: string }) {
  return (
    <>
      <SkillsView userId={userId} />
      <AreasView userId={userId} />
    </>
  );
}

function SkillsView({ userId }: { userId: string }) {
  const { services, mySkills, isLoading } = useProviderSkills(userId);

  const groups = useMemo<Group[]>(() => {
    const ids = new Set((mySkills ?? []).map((skill) => skill.serviceId));
    const byMain = new Map<string, Group>();
    services
      .filter((service) => ids.has(service.id))
      .forEach((service) => {
        if (!byMain.has(service.categoryId)) byMain.set(service.categoryId, { key: service.categoryId, title: service.category?.name ?? 'General services', items: [] });
        byMain.get(service.categoryId)!.items.push({ key: service.id, label: service.nameBn || service.name });
      });
    return [...byMain.values()].sort((a, b) => a.title.localeCompare(b.title));
  }, [services, mySkills]);

  return (
    <section className="w-full border-t border-line pt-[24px]">
      <h4 className="text-[16px] font-semibold text-ink">Services I offer</h4>
      {isLoading ? (
        <p className="mt-[8px] text-[14px] font-medium text-muted">Loading...</p>
      ) : groups.length === 0 ? (
        <p className="mt-[8px] text-[13px] font-semibold text-[#b7791f]">No service chosen yet, so you get no new orders. Tap the edit icon to add.</p>
      ) : (
        <GroupList groups={groups} />
      )}
    </section>
  );
}

function AreasView({ userId }: { userId: string }) {
  const { data: areas, isLoading } = useProviderAreas(userId);
  const { districts } = useLocationOptions(null);
  const districtIds = useMemo(() => [...new Set((areas ?? []).map((area) => area.districtId))], [areas]);

  // Same keys as useLocationOptions, so the names are shared with the edit form's cache.
  const upazilaQueries = useQueries({
    queries: districtIds.map((districtId) => ({
      queryKey: ['locations', 'upazilas', districtId],
      queryFn: () => locationsService.getUpazilas(districtId),
      staleTime: Infinity,
    })),
  });

  const groups = useMemo<Group[]>(() => {
    const upazilaNames = new Map<number, string>();
    upazilaQueries.forEach((query) => query.data?.forEach((upazila) => upazilaNames.set(upazila.id, upazila.bnName)));
    return districtIds.map((districtId) => ({
      key: String(districtId),
      title: districts.find((district) => district.id === districtId)?.bnName ?? '...',
      items: (areas ?? [])
        .filter((area) => area.districtId === districtId)
        .map((area) => ({ key: String(area.upazilaId), label: upazilaNames.get(area.upazilaId) ?? '...' })),
    }));
  }, [areas, districtIds, districts, upazilaQueries]);

  return (
    <section className="w-full border-t border-line pt-[24px]">
      <h4 className="text-[16px] font-semibold text-ink">Where I work</h4>
      {isLoading ? (
        <p className="mt-[8px] text-[14px] font-medium text-muted">Loading...</p>
      ) : groups.length === 0 ? (
        <p className="mt-[8px] text-[13px] font-semibold text-[#b7791f]">No area chosen yet, so you get no new orders. Tap the edit icon to add.</p>
      ) : (
        <GroupList groups={groups} />
      )}
    </section>
  );
}
