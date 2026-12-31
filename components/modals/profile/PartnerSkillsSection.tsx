'use client';

import { useEffect, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { usePartnerSkills, useSavePartnerSkills } from '@/hooks/usePartnerSkills';
import { useMyPartnerKind } from '@/hooks/useMyPartnerKind';
import { kindOf } from '@/components/super-app/ServiceKindTabs';
import { catalogService } from '@/services/catalog.service';
import { ServiceKind } from '@/types/catalog.types';
import { Service } from '@/types/service.types';
import { useLocalizedName, useT } from '@/lib/i18n';

const selectClass =
  'h-[44px] w-full cursor-pointer rounded-[10px] border border-line bg-white px-[12px] text-[15px] font-medium text-ink outline-none focus:border-primary';

/*
 * "Services I offer", built the same way as "Where I work" (district -> upazila): pick a category (the top bar's
 * AC, BC, ...) from the dropdown, and its main services appear below to tick; a main service is the skill. Picking
 * another category shows that one instead; ticks made under the first are kept. Ticking a main service saves all of
 * its current sub-services (orders match on those). One with no sub-service yet cannot be ticked.
 * It lives inside Edit Profile and in the verification form, and saves on its own button.
 *
 * Only the categories of the partner's own kind are offered (owner, 2026-12-12): a digital partner sees digital
 * categories, a Home & Field partner sees Home & Field ones. Without a kind (a partner from before the two kinds)
 * the list is the whole catalog, as it always was.
 *
 * `kind="ALL"` says "every category, do not look one up": that is what a specialist gets (owner, 2026-12-29). A
 * specialist is not a partner, so a partner kind must not decide what work they can tick — and the lookup read the
 * same cache the verification form fills, which is how a specialist with a partner side lost the digital ones.
 *
 * In the verification form there is no button of its own: the step's Next saves the ticks with everything else
 * (owner, 2026-12-29). `onSelectionChange` tells that form what is ticked and `showSaveButton={false}` takes the
 * button away; Edit Profile passes neither and is unchanged.
 */
export function PartnerSkillsSection({
  userId,
  kind,
  title = 'Services I offer',
  showSaveButton = true,
  forMember = false,
  onSelectionChange,
}: {
  userId: string;
  kind?: ServiceKind | 'ALL';
  /** What the section is called: a specialist ticks the work they can do, not services they sell. */
  title?: string;
  showSaveButton?: boolean;
  /** The office filling this partner's form in for them: the same picker, over the office's routes. */
  forMember?: boolean;
  onSelectionChange?: (serviceIds: string[]) => void;
}) {
  const t = useT();
  const l = useLocalizedName();
  const { services, mySkills, isLoading: isLoadingSkills } = usePartnerSkills(userId, { forMember });
  // The kind of the account's own partner side, when the caller does not say which.
  const myKind = useMyPartnerKind(userId, !kind);
  const shownKind = kind === 'ALL' ? undefined : (kind ?? myKind);
  const save = useSavePartnerSkills(userId, { forMember });
  const { data: groups = [], isLoading: isLoadingGroups } = useQuery({ queryKey: ['catalog-groups'], queryFn: catalogService.getGroups, staleTime: 60_000 });
  const { data: mainServices = [], isLoading: isLoadingMains } = useQuery({
    queryKey: ['partner-skill-main-services'],
    queryFn: () => catalogService.getMainServices(),
    staleTime: 0,
  });
  const isLoading = isLoadingSkills || isLoadingGroups || isLoadingMains;
  // The categories this partner may work in; everything below is built from these only.
  const shownGroups = useMemo(() => (shownKind ? groups.filter((group) => kindOf(group) === shownKind) : groups), [groups, shownKind]);

  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [hasLoadedSaved, setHasLoadedSaved] = useState(false);
  const [groupId, setGroupId] = useState<string | null>(null);

  // main service id -> its category, so a sub-service finds its category without another request.
  const groupOfMain = useMemo(() => new Map(mainServices.map((main) => [main.id, main.groupId ?? ''])), [mainServices]);

  // Adopt the saved skills once everything is in (state derived during render, no effect); after that the edits win.
  if (mySkills && !isLoading && !hasLoadedSaved) {
    setHasLoadedSaved(true);
    setSelectedIds(new Set(mySkills.map((skill) => skill.serviceId)));
    // Open on the category of the first saved skill, so what they offer is in front of them.
    const first = services.find((service) => service.id === mySkills[0]?.serviceId);
    if (first) setGroupId(groupOfMain.get(first.categoryId) || null);
  }

  const subServicesByMain = useMemo(() => {
    const byMain = new Map<string, Service[]>();
    services.forEach((service) => byMain.set(service.categoryId, [...(byMain.get(service.categoryId) ?? []), service]));
    return byMain;
  }, [services]);

  // Ticked main services per category, for the dropdown's "· n" and the summary line.
  const countsByGroup = useMemo(() => {
    const counts = new Map<string, number>();
    mainServices.forEach((main) => {
      const subs = subServicesByMain.get(main.id) ?? [];
      if (subs.length === 0 || !subs.every((service) => selectedIds.has(service.id))) return;
      const group = main.groupId ?? '';
      counts.set(group, (counts.get(group) ?? 0) + 1);
    });
    return counts;
  }, [mainServices, subServicesByMain, selectedIds]);

  // A category of the other kind can never be the open one (saved skills may point at one).
  const openGroupId = shownGroups.some((group) => group.id === groupId) ? groupId : null;
  const shownMains = mainServices.filter((main) => main.groupId === openGroupId);
  const shownSubs = shownMains.flatMap((main) => subServicesByMain.get(main.id) ?? []);
  const allShownSelected = shownSubs.length > 0 && shownSubs.every((service) => selectedIds.has(service.id));

  // A main service is the skill: it is on when every one of its sub-services is, and ticking it saves them all
  // (orders still match on sub-services, so routing is unchanged).
  const isMainOn = (mainId: string) => {
    const subs = subServicesByMain.get(mainId) ?? [];
    return subs.length > 0 && subs.every((service) => selectedIds.has(service.id));
  };
  const toggleMain = (mainId: string) => {
    const subs = subServicesByMain.get(mainId) ?? [];
    const turnOff = isMainOn(mainId);
    setSelectedIds((previous) => {
      const next = new Set(previous);
      subs.forEach((service) => (turnOff ? next.delete(service.id) : next.add(service.id)));
      return next;
    });
  };
  const chosenMainCount = mainServices.filter((main) => isMainOn(main.id)).length;

  // What is ticked right now, for a form that saves it with its own button. Only once the saved skills are in, or
  // the form would be told "nothing ticked" while they are still loading.
  useEffect(() => {
    if (!hasLoadedSaved) return;
    onSelectionChange?.([...selectedIds]);
  }, [hasLoadedSaved, selectedIds, onSelectionChange]);

  const toggleAllShown = () =>
    setSelectedIds((previous) => {
      const next = new Set(previous);
      shownSubs.forEach((service) => (allShownSelected ? next.delete(service.id) : next.add(service.id)));
      return next;
    });

  return (
    <section className="w-full border-t border-line pt-[24px]">
      <h4 className="text-[16px] font-semibold text-ink">{t(title)}</h4>
      <p className="mt-[4px] text-[13px] font-medium leading-relaxed text-muted">
        Pick a category, tick what you do.
        {hasLoadedSaved && selectedIds.size === 0 && <span className="font-semibold text-[#b7791f]"> {t('None ticked: no orders.')}</span>}
      </p>

      <select value={openGroupId ?? ''} onChange={(event) => setGroupId(event.target.value || null)} className={`mt-[12px] ${selectClass}`} aria-label={t('Category')}>
        <option value="">{isLoading ? t('Loading categories...') : t('Choose a category')}</option>
        {shownGroups.map((group) => (
          <option key={group.id} value={group.id}>
            {l(group.name, group.nameBn)}
            {/* Digital categories sit in the same list: one word says which tab a category belongs to. */}
            {group.kind === 'DIGITAL' ? ' · Digital' : ''}
            {countsByGroup.get(group.id) ? ` · ${countsByGroup.get(group.id)}` : ''}
          </option>
        ))}
      </select>

      {openGroupId !== null && (
        <div className="mt-[12px] flex flex-col gap-[10px]">
          {shownMains.length === 0 && <p className="text-[14px] font-medium text-muted">{t('No service in this category yet.')}</p>}
          {shownSubs.length > 0 && (
            <button type="button" onClick={toggleAllShown} className="w-fit cursor-pointer text-[14px] font-semibold text-primary hover:underline">
              {allShownSelected ? t('Clear this category') : t('Select the whole category')}
            </button>
          )}
          <div className="flex flex-wrap gap-[8px]">
            {shownMains.map((main) => {
              const hasSubs = (subServicesByMain.get(main.id) ?? []).length > 0;
              const isOn = isMainOn(main.id);
              return (
                <button
                  key={main.id}
                  type="button"
                  aria-pressed={isOn}
                  disabled={!hasSubs}
                  onClick={() => toggleMain(main.id)}
                  title={hasSubs ? undefined : 'No service added under it yet'}
                  className={`h-[34px] cursor-pointer rounded-full border px-[12px] text-[13px] font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${isOn ? 'border-secondary bg-secondary text-ink' : 'border-line bg-white text-muted hover:bg-surface'}`}
                >
                  {l(main.name, main.nameBn)}
                </button>
              );
            })}
          </div>
        </div>
      )}

      <div className="mt-[16px] flex items-center justify-between gap-[12px]">
        <span className="text-[13px] font-semibold text-ink">
          {chosenMainCount === 0 ? 'Nothing chosen yet' : `${chosenMainCount} service(s) in ${countsByGroup.size} category(ies)`}
        </span>
        {showSaveButton && (
          <button
            type="button"
            disabled={save.isPending || isLoading}
            onClick={() => save.mutate([...selectedIds])}
            className="h-[38px] cursor-pointer rounded-[8px] bg-primary px-[16px] text-[14px] font-semibold text-white hover:bg-primary/90 disabled:cursor-not-allowed disabled:bg-primary-disabled"
          >
            {save.isPending ? t('Saving...') : t('Save services')}
          </button>
        )}
      </div>
    </section>
  );
}
