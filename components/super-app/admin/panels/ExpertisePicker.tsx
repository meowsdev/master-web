'use client';

import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { catalogService } from '@/services/catalog.service';
import { servicesService } from '@/services/services.service';
import { Service } from '@/types/service.types';

/*
<<<<<<< Updated upstream
 * দক্ষতা (expertise): which services this person works in, chosen the same way as a partner's skills — a category,
=======
 * Expertise: which services this person works in, chosen the same way as a partner's skills — a category,
>>>>>>> Stashed changes
 * then its main services; a main service on means all of its sub-services. Controlled: it holds no state of its own.
 */
export function ExpertisePicker({ value, onChange, groupId, onGroupChange }: { value: string[]; onChange: (serviceIds: string[]) => void; groupId: string | null; onGroupChange: (groupId: string | null) => void }) {
  const { data: services = [], isLoading } = useQuery<Service[]>({ queryKey: ['partner-skill-services'], queryFn: () => servicesService.getServices(), staleTime: 60_000 });
  const { data: groups = [] } = useQuery({ queryKey: ['catalog-groups'], queryFn: catalogService.getGroups, staleTime: 60_000 });
  const { data: mainServices = [] } = useQuery({ queryKey: ['partner-skill-main-services'], queryFn: () => catalogService.getMainServices(), staleTime: 60_000 });

  const chosen = useMemo(() => new Set(value), [value]);
  const subsByMain = useMemo(() => {
    const byMain = new Map<string, Service[]>();
    services.forEach((service) => byMain.set(service.categoryId, [...(byMain.get(service.categoryId) ?? []), service]));
    return byMain;
  }, [services]);

  const isMainOn = (mainId: string) => {
    const subs = subsByMain.get(mainId) ?? [];
    return subs.length > 0 && subs.every((service) => chosen.has(service.id));
  };
  const toggleMain = (mainId: string) => {
    const turnOff = isMainOn(mainId);
    const next = new Set(chosen);
    (subsByMain.get(mainId) ?? []).forEach((service) => (turnOff ? next.delete(service.id) : next.add(service.id)));
    onChange([...next]);
  };
  const chosenCount = mainServices.filter((main) => isMainOn(main.id)).length;

  return (
    <div className="mt-[10px]">
      <p className="mb-[6px] text-[13px] font-semibold text-ink">Expertise (services)</p>
      <select
        value={groupId ?? ''}
        onChange={(event) => onGroupChange(event.target.value || null)}
        aria-label="Category"
        className="h-[44px] w-full cursor-pointer rounded-[10px] border border-line bg-white px-[12px] text-[14px] font-medium text-ink"
      >
        <option value="">{isLoading ? 'Loading...' : 'Choose a category'}</option>
        {groups.map((group) => (
          <option key={group.id} value={group.id}>
            {group.name}
          </option>
        ))}
      </select>
      {groupId && (
        <div className="mt-[10px] flex flex-wrap gap-[8px]">
          {mainServices
            .filter((main) => main.groupId === groupId)
            .map((main) => {
              const hasSubs = (subsByMain.get(main.id) ?? []).length > 0;
              const isOn = isMainOn(main.id);
              return (
                <button
                  key={main.id}
                  type="button"
                  aria-pressed={isOn}
                  disabled={!hasSubs}
                  onClick={() => toggleMain(main.id)}
                  className={`h-[34px] cursor-pointer rounded-full border px-[12px] text-[13px] font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${isOn ? 'border-secondary bg-secondary text-ink' : 'border-line bg-white text-muted hover:bg-surface'}`}
                >
                  {main.name}
                </button>
              );
            })}
        </div>
      )}
      <p className="mt-[8px] text-[12px] font-medium text-muted">{chosenCount === 0 ? 'No service chosen' : `${chosenCount} services chosen`}</p>
    </div>
  );
}
