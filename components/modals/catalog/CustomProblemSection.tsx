'use client';

import { ReactNode, useState } from 'react';
import { useLocalizedName, useT } from '@/lib/i18n';
import { useQuery } from '@tanstack/react-query';
import { CheckmarkCircle02Icon } from '@hugeicons/core-free-icons';
import { EntityPicture } from '@/components/common/EntityPicture';
import { FormPart } from '@/components/modals/place-order/FormPart';
import { OrderSelect } from '@/components/modals/place-order/OrderField';
import { ChipRow } from '@/components/super-app/ChipRow';
import { ServiceKindTabs, kindOf } from '@/components/super-app/ServiceKindTabs';
import { catalogService } from '@/services/catalog.service';
import { ServiceKind } from '@/types/catalog.types';

/**
 * The "what is the problem" part of a custom order: a category, one of its main services, and the problem in words.
 * Shared by the client's Custom Request and the Custom order of an admin, partner or specialist, so both look and
 * behave the same. `initialMainServiceId`: the main service whose chat is open, chosen from the start.
 *
 * `limitTo` is a partner the client picked on their page (owner, 2027-01-01): the kind is theirs and the only
 * services offered are the ones they work in, so nothing can be asked of them that they do not do. The kind tabs
 * and the category chips then have nothing left to choose and are not drawn (`locked`).
 */
export function useCustomProblem(
  initialMainServiceId: string | null = null,
  limitTo?: { kind: ServiceKind; categoryIds: string[] },
) {
  const [chosenMainServiceId, setChosenMainServiceId] = useState(initialMainServiceId ?? '');
  const [groupChoice, setGroupChoice] = useState<string | null>(null);
  const [kindChoice, setKindChoice] = useState<ServiceKind | null>(null);
  const [description, setDescription] = useState('');

  const { data: groups = [] } = useQuery({ queryKey: ['catalog-groups'], queryFn: catalogService.getGroups, staleTime: 60_000 });
  const { data: mainServices = [] } = useQuery({ queryKey: ['catalog-main-services-all'], queryFn: () => catalogService.getMainServices(), staleTime: 60_000 });
  // The chosen service's own group, so a chat opened from a digital service opens the form on the Digital tab.
  const openGroup = groups.find((group) => group.id === mainServices.find((main) => main.id === chosenMainServiceId)?.groupId);
  // Home & Field or Digital (owner, 2026-12-12): the same two tabs as the services list, one level above the
  // category chips. The tab decides which categories are offered below, and nothing else.
  const serviceKind = limitTo ? limitTo.kind : (kindChoice ?? (openGroup ? kindOf(openGroup) : 'HOME'));
  const kindGroups = groups.filter((group) => kindOf(group) === serviceKind);
  // A category is always chosen: the pick, else the open chat's category, else the first one of this kind.
  const groupId = groupChoice ?? (openGroup && kindOf(openGroup) === serviceKind ? openGroup.id : null) ?? kindGroups[0]?.id ?? null;
  const mainOptions = limitTo
    ? mainServices.filter((main) => limitTo.categoryIds.includes(main.id))
    : mainServices.filter((main) => main.groupId === groupId);
  const chosenMain = mainServices.find((main) => main.id === chosenMainServiceId);
  // The picture at the top: the chosen service's icon, else the chosen category's.
  const headerPicture = (chosenMain && (chosenMain.iconUrl || chosenMain.imageUrl)) || groups.find((group) => group.id === groupId)?.iconUrl || null;

  const isDone = Boolean(chosenMainServiceId && description.trim().length >= 5);
  // A digital job has no "problem": the box is where the work itself is described (owner, 2026-12-29).
  const describeLabel = serviceKind === 'DIGITAL' ? 'Project description' : 'Problem';
  const missing = [!chosenMainServiceId && 'Service', description.trim().length < 5 && describeLabel].filter((field): field is string => Boolean(field));

  const selectGroup = (id: string) => {
    if (id === groupId) return;
    setGroupChoice(id);
    setChosenMainServiceId('');
  };

  /** The other tab: the category and the service start again, because both belong to the kind. */
  const selectKind = (kind: ServiceKind) => {
    if (kind === serviceKind) return;
    setKindChoice(kind);
    setGroupChoice(null);
    setChosenMainServiceId('');
  };

  return { groups: kindGroups, serviceKind, selectKind, groupId, selectGroup, mainOptions, chosenMainServiceId, setChosenMainServiceId, chosenMain, description, setDescription, headerPicture, isDone, missing, locked: Boolean(limitTo) };
}

export type CustomProblem = ReturnType<typeof useCustomProblem>;

/** The same 120px circle as the profile photo: the chosen category's icon, then the service's once one is picked. */
export function CustomProblemPicture({ problem }: { problem: CustomProblem }) {
  return (
    <div className="flex justify-center">
      <div className="flex size-[120px] shrink-0 items-center justify-center overflow-hidden rounded-full bg-surface text-[48px]">
        <EntityPicture source={problem.headerPicture} />
      </div>
    </div>
  );
}

/*
 * Categories as a scrolling row of chips with their icons (one is always chosen), the main services of that category
 * in a dropdown (no prices), then the problem in words. `children` go at the end of the card (staff add the price).
 */
export function CustomProblemSection({
  problem,
  isDone = problem.isDone,
  hideDescription = false,
  children,
}: {
  problem: CustomProblem;
  isDone?: boolean;
  /** A digital quotation writes the work out in its own box, so this card leaves the description out. */
  hideDescription?: boolean;
  children?: ReactNode;
}) {
  const t = useT();
  const l = useLocalizedName();

  return (
    <FormPart step={1} title={t('Problem')} hint={t('What happened')} isDone={isDone}>
      {/* The kind first, exactly as in the services list: it decides which categories the chips below show.
          A partner was picked: the kind and the categories are theirs, so there is nothing left to choose. */}
      {!problem.locked && (
        <>
          <div className="pb-[14px]">
            <ServiceKindTabs activeKind={problem.serviceKind} onSelect={problem.selectKind} />
          </div>

          {/* Categories, like the sidebar filters but with their icons; scroll sideways for more. */}
          <ChipRow
            label={t('Categories')}
            rowClassName="pt-[4px] pb-[14px]"
            activeId={problem.groupId}
            chips={problem.groups.map((group) => ({
              id: group.id,
              label: l(group.name, group.nameBn),
              // The category's own icon (uploaded in the admin's category box); a placeholder until one is set.
              icon: <EntityPicture source={group.iconUrl} />,
            }))}
            onSelect={problem.selectGroup}
          />
        </>
      )}

      {/* The category's main services, picked from a dropdown the same way as the district (no prices). */}
      <OrderSelect
        icon={CheckmarkCircle02Icon}
        placeholder={problem.mainOptions.length === 0 ? t('No service here yet') : t('Choose a service')}
        value={problem.chosenMainServiceId || null}
        options={problem.mainOptions.map((main) => ({ value: main.id, label: l(main.name, main.nameBn) }))}
        onChange={(value) => problem.setChosenMainServiceId(value ? String(value) : '')}
      />
      {!hideDescription && (
        <textarea
          value={problem.description}
          onChange={(event) => problem.setDescription(event.target.value)}
          maxLength={1000}
          rows={4}
          // Home & Field asks what went wrong; a digital job is described, not repaired (owner, 2026-12-29).
          placeholder={problem.serviceKind === 'DIGITAL' ? t('Write the project description...') : t('What is the problem?')}
          className="mt-[14px] w-full resize-none rounded-[8px] border border-line p-[10px] text-[14px] font-medium text-ink outline-none placeholder:text-muted focus:border-primary"
        />
      )}
      {children}
    </FormPart>
  );
}
