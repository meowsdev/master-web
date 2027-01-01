'use client';

import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { catalogService } from '@/services/catalog.service';
import { useLocalizedName, useT } from '@/lib/i18n';
import type { PartnerPage, PartnerPageSkill } from '@/services/partner-page.service';

/**
 * **What this partner does -- and nothing else.** Every line is one of their own skills, the work they have
 * switched on for themselves (`ServiceAssignee`); the catalog's other work is not here, and nor is any other
 * partner's.
 *
 * **It is a list, not a shop** (owner, 2027-01-01). The packages with their prices and Tap to Schedule were
 * taken off this page: ordering from a partner's profile is always a **custom order**, where the price is
 * agreed in the chat of that order. So this section only answers "what do they do", and the one button below
 * is how the work starts. Their packages are still ordered the ordinary way, on the service's own page.
 */
export function PartnerWorkSection({ page }: { page: PartnerPage }) {
  const t = useT();
  const l = useLocalizedName();

  // Only for the headings: the names of the main services their skills sit under.
  const { data: mainServices = [] } = useQuery({
    queryKey: ['catalog-main-services-all'],
    queryFn: () => catalogService.getMainServices(),
    staleTime: 60_000,
  });

  const groups = useMemo(() => {
    const byCategory = new Map<string, PartnerPageSkill[]>();
    for (const skill of page.skills) {
      const held = byCategory.get(skill.categoryId);
      if (held) held.push(skill);
      else byCategory.set(skill.categoryId, [skill]);
    }
    return [...byCategory].map(([categoryId, skills]) => {
      const main = mainServices.find((service) => service.id === categoryId);
      return { categoryId, name: main ? l(main.name, main.nameBn) : '', skills };
    });
  }, [page.skills, mainServices, l]);

  if (groups.length === 0) return null;

  return (
    <section className="mx-auto mt-[24px] w-full max-w-[560px]">
      <h2 className="text-[13px] font-semibold uppercase tracking-[0.5px] text-muted">{t('What they do')}</h2>

      <div className="mt-[10px] flex flex-col gap-[12px]">
        {groups.map((group) => (
          <div key={group.categoryId} className="rounded-[12px] border border-line bg-white p-[12px]">
            {group.name && <p className="text-[14px] font-semibold text-ink">{group.name}</p>}
            <ul className="mt-[8px] flex flex-wrap gap-[6px]">
              {group.skills.map((skill) => (
                <li
                  key={skill.id}
                  className="rounded-full bg-surface px-[10px] py-[4px] text-[13px] font-medium text-ink"
                >
                  {l(skill.name, skill.nameBn)}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}
