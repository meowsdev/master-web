'use client';

import { useMemo } from 'react';
import { useLocalizedName, useT } from '@/lib/i18n';
import { useQueries, useQuery } from '@tanstack/react-query';
import { catalogService } from '@/services/catalog.service';
import { useLocationOptions } from '@/hooks/useLocationOptions';
import { usePartnerAreas } from '@/hooks/usePartnerAreas';
import { useMyPartnerKind } from '@/hooks/useMyPartnerKind';
import { usePartnerSkills } from '@/hooks/usePartnerSkills';
import { locationsService } from '@/services/locations.service';

import { LoadingState } from '@/components/ui/BrandLoader';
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

/** One offered sub-service with the main service it sits under. */
export interface OfferedService {
  id: string;
  label: string;
  mainServiceId: string;
  mainServiceName: string;
}

/*
 * Read-only "Services I offer" list. The skill is the main service, so it shows the main services offered as chips
 * under their category (AC, BC, ...), the same way the edit dropdown groups them.
 */
export function OfferedServicesView({ title, services, isLoading, emptyText }: { title: string; services: OfferedService[]; isLoading: boolean; emptyText: string }) {
  const t = useT();
  const l = useLocalizedName();
  // Same key as the edit section's list, so the category of each main service is usually cached already.
  const { data: catalogMains = [], isLoading: isLoadingMains } = useQuery({
    queryKey: ['partner-skill-main-services'],
    queryFn: () => catalogService.getMainServices(),
    staleTime: 0,
  });

  const groups = useMemo<Group[]>(() => {
    const byGroup = new Map<string, Group>();
    const seenMains = new Set<string>();
    services.forEach((service) => {
      if (seenMains.has(service.mainServiceId)) return;
      seenMains.add(service.mainServiceId);
      const main = catalogMains.find((entry) => entry.id === service.mainServiceId);
      const groupKey = main?.groupId ?? 'other';
      const groupTitle = main?.group ? l(main.group.name, main.group.nameBn) : t('Other');
      if (!byGroup.has(groupKey)) byGroup.set(groupKey, { key: groupKey, title: groupTitle, items: [] });
      byGroup.get(groupKey)!.items.push({ key: service.mainServiceId, label: main ? l(main.name, main.nameBn) : service.mainServiceName });
    });
    return [...byGroup.values()].sort((a, b) => a.title.localeCompare(b.title));
  }, [services, catalogMains, l, t]);

  return (
    <section className="w-full border-t border-line pt-[24px]">
      <h4 className="text-[16px] font-semibold text-ink">{t(title)}</h4>
      {isLoading || (services.length > 0 && isLoadingMains) ? (
        <LoadingState />
      ) : groups.length === 0 ? (
        <p className="mt-[8px] text-[13px] font-semibold text-[#b7791f]">{t(emptyText)}</p>
      ) : (
        <GroupList groups={groups} />
      )}
    </section>
  );
}

/** Read-only "Where I work" list: upazilas as chips under their district (names from the cached location lists). */
export function ServiceAreasView({ title, areas, isLoading, emptyText }: { title: string; areas: { districtId: number; upazilaId: number }[]; isLoading: boolean; emptyText: string }) {
  const t = useT();
  const { districts } = useLocationOptions(null);
  const districtIds = useMemo(() => [...new Set(areas.map((area) => area.districtId))], [areas]);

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
    upazilaQueries.forEach((query) => query.data?.forEach((upazila) => upazilaNames.set(upazila.id, upazila.name)));
    return districtIds.map((districtId) => ({
      key: String(districtId),
      title: districts.find((district) => district.id === districtId)?.name ?? '...',
      items: areas
        .filter((area) => area.districtId === districtId)
        .map((area) => ({ key: String(area.upazilaId), label: upazilaNames.get(area.upazilaId) ?? '...' })),
    }));
  }, [areas, districtIds, districts, upazilaQueries]);

  return (
    <section className="w-full border-t border-line pt-[24px]">
      <h4 className="text-[16px] font-semibold text-ink">{t(title)}</h4>
      {isLoading ? (
        <LoadingState />
      ) : groups.length === 0 ? (
        <p className="mt-[8px] text-[13px] font-semibold text-[#b7791f]">{t(emptyText)}</p>
      ) : (
        <GroupList groups={groups} />
      )}
    </section>
  );
}

/*
 * What this account has ticked as its own skills, in the shape the read-only list wants. Both the partner's and
 * the specialist's profile read it, so the two never drift apart.
 */
function useMyOfferedServices(userId: string) {
  const { services, mySkills, isLoading } = usePartnerSkills(userId);
  const offered = useMemo<OfferedService[]>(() => {
    const ids = new Set((mySkills ?? []).map((skill) => skill.serviceId));
    return services
      .filter((service) => ids.has(service.id))
      .map((service) => ({
        id: service.id,
        label: service.name,
        mainServiceId: service.categoryId,
        mainServiceName: service.category?.name ?? 'General services',
      }));
  }, [services, mySkills]);
  return { offered, isLoading };
}

/*
 * Read-only "Services I offer" on a specialist's own profile view (owner, 2026-12-31): a specialist has no work
 * areas of their own -- they go where their partner's orders are -- so this is the skills list alone, the same
 * one the edit panel saves.
 */
export function SpecialistSkillsView({ userId }: { userId: string }) {
  const t = useT();
  const { offered, isLoading } = useMyOfferedServices(userId);
  return (
    <OfferedServicesView
      title={t('Work I can do')}
      services={offered}
      isLoading={isLoading}
      emptyText={t('No work chosen yet, so you get no new jobs. Tap the edit icon to add.')}
    />
  );
}

/*
 * Read-only "Services I offer" and "Where I work" on a partner's own profile view. Same data and cache keys as the
 * edit sections (PartnerSkillsSection, PartnerAreasSection), so a save there shows here at once.
 */
export function PartnerOfferingsView({ userId }: { userId: string }) {
  const t = useT();
  const { offered, isLoading: isLoadingSkills } = useMyOfferedServices(userId);
  const { data: areas, isLoading: isLoadingAreas } = usePartnerAreas(userId);
  // A digital partner delivers online, so "where I work" is not theirs to answer (owner, 2026-12-29).
  const isDigital = useMyPartnerKind(userId) === 'DIGITAL';

  return (
    <>
      <OfferedServicesView
        title={t('Services I offer')}
        services={offered}
        isLoading={isLoadingSkills}
        emptyText={t('No service chosen yet, so you get no new orders. Tap the edit icon to add.')}
      />
      {isDigital ? (
        <section className="w-full border-t border-line pt-[24px]">
          <h4 className="text-[16px] font-semibold text-ink">{t('Where I work')}</h4>
          <p className="mt-[4px] text-[13px] font-medium leading-relaxed text-muted">{t('A digital partner works online, so no area is needed: orders reach them from anywhere.')}</p>
        </section>
      ) : (
        <ServiceAreasView
          title={t('Where I work')}
          areas={areas ?? []}
          isLoading={isLoadingAreas}
          emptyText={t('No area chosen yet, so you get no new orders. Tap the edit icon to add.')}
        />
      )}
    </>
  );
}
