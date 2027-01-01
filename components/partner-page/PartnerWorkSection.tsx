'use client';

import { useMemo, useState } from 'react';
import { useQueries, useQuery } from '@tanstack/react-query';
import { HugeiconsIcon } from '@hugeicons/react';
import { ArrowDown01Icon } from '@hugeicons/core-free-icons';
import { PackageCard, fromClientCard, type PackageCardData } from '@/components/super-app/catalog/PackageCard';
import { usePackageSchedule } from '@/components/super-app/catalog/usePackageSchedule';
import { catalogService } from '@/services/catalog.service';
import { useCatalogPanelStore } from '@/store/useCatalogPanelStore';
import { useLocalizedName, useT } from '@/lib/i18n';
import type { PartnerPage } from '@/services/partner-page.service';

/**
 * **What this partner does -- and nothing else.** Every card is one of their own packages, the ones they have
 * switched on for themselves (`ServiceAssignee`); the catalog's other work is not here, and nor is any other
 * partner's. The backend answers their page with their own assignments alone, and the catalog read below is
 * then narrowed to exactly those ids (owner, 2027-01-01).
 *
 * **The cards are the catalog's own cards** (`PackageCard`), nothing drawn twice: the same picture, price,
 * option picker and Tap to Schedule a client sees inside a service's Services tab. The only difference is
 * where the order goes -- this partner, picked by the client, with no offer wave.
 *
 * The packages sit under the main service they belong to, and each service **folds away**: a partner with many
 * skills would otherwise be a long scroll. The first one is open, the rest wait to be asked for.
 */
export function PartnerWorkSection({ page }: { page: PartnerPage }) {
  const t = useT();
  const l = useLocalizedName();

  /* Their main services, in the order their own packages first appear. */
  const categoryIds = useMemo(() => [...new Set(page.skills.map((skill) => skill.categoryId))], [page.skills]);
  const skillIds = useMemo(() => new Set(page.skills.map((skill) => skill.id)), [page.skills]);

  // Only for the headings: the names of those main services.
  const { data: mainServices = [] } = useQuery({
    queryKey: ['catalog-main-services-all'],
    queryFn: () => catalogService.getMainServices(),
    staleTime: 60_000,
  });

  /*
   * One catalog read per main service, on the very key the Services tab uses: a client who has already opened
   * that service pays for nothing here, and the cards are the same objects either way.
   */
  const reads = useQueries({
    queries: categoryIds.map((categoryId) => ({
      queryKey: ['catalog-main-service', categoryId],
      queryFn: () => catalogService.getMainService(categoryId),
      staleTime: 30_000,
    })),
  });

  const groups = categoryIds.map((categoryId, index) => {
    const detail = reads[index]?.data;
    const main = mainServices.find((service) => service.id === categoryId);
    return {
      categoryId,
      name: main ? l(main.name, main.nameBn) : (detail?.name ?? ''),
      iconUrl: detail?.iconUrl ?? null,
      isLoading: reads[index]?.isLoading ?? false,
      // Their own packages of this service, and no others.
      cards: (detail?.services ?? []).filter((service) => skillIds.has(service.id)).map(fromClientCard),
    };
  });

  if (groups.length === 0) return null;

  return (
    <section className="mt-[24px]">
      <h3 className="text-[15px] font-semibold tracking-[-0.2px] text-ink">{t('What they do')}</h3>
      <p className="mt-[4px] text-[13px] leading-relaxed text-muted">
        {t('Pick a package, or order custom below and agree the price in the chat.')}
      </p>

      <div className="mt-[14px] flex flex-col gap-[10px]">
        {groups.map((group, index) => (
          <ServiceGroup key={group.categoryId} group={group} partnerUserId={page.userId} startsOpen={index === 0} />
        ))}
      </div>
    </section>
  );
}

interface Group {
  categoryId: string;
  name: string;
  iconUrl: string | null;
  isLoading: boolean;
  cards: PackageCardData[];
}

/** One main service of theirs, folded: its name and how many packages, then the cards when it is opened. */
function ServiceGroup({ group, partnerUserId, startsOpen }: { group: Group; partnerUserId: string; startsOpen: boolean }) {
  const t = useT();
  const [isOpen, setIsOpen] = useState(startsOpen);
  const openSubService = useCatalogPanelStore((state) => state.openSubService);
  const selectedId = useCatalogPanelStore((state) =>
    state.kind === 'subService' && state.mainServiceId === group.categoryId ? state.subServiceId : null,
  );

  return (
    <div className="overflow-hidden rounded-[14px] border border-line bg-white">
      <button
        type="button"
        onClick={() => setIsOpen((open) => !open)}
        aria-expanded={isOpen}
        className="flex w-full cursor-pointer items-center gap-[10px] px-[14px] py-[12px] text-left transition-colors hover:bg-surface"
      >
        <span className="min-w-0 flex-1 truncate text-[14px] font-semibold text-ink">{group.name}</span>
        <span className="shrink-0 text-[12px] font-medium text-muted">
          {group.isLoading ? t('Loading...') : `${group.cards.length} ${t(group.cards.length === 1 ? 'package' : 'packages')}`}
        </span>
        <HugeiconsIcon
          icon={ArrowDown01Icon}
          size={18}
          strokeWidth={2}
          className={`shrink-0 text-muted transition-transform ${isOpen ? 'rotate-180' : ''}`}
        />
      </button>

      {/*
        * Two cards to a row once there is room for two, one when there is not (owner, 2027-01-01). It is a
        * container query, not a screen width: the middle column is wide on its own and narrow with a panel
        * open beside it, so the cards follow the room they actually have, not the window's size.
        */}
      {isOpen && (
        <div className="@container border-t border-line bg-surface p-[14px]">
          <div className="flex flex-col gap-[16px] @2xl:grid @2xl:grid-cols-2 @2xl:items-start">
            {group.isLoading && <div className="h-[166px] w-full animate-pulse rounded-[14px] bg-panel" />}
            {!group.isLoading && group.cards.length === 0 && (
              <p className="py-[8px] text-center text-[13px] text-muted @2xl:col-span-2">
                {t('Nothing published here yet.')}
              </p>
            )}
            {group.cards.map((card) => (
              <PartnerPackage
                key={card.id}
                card={card}
                group={group}
                partnerUserId={partnerUserId}
                isSelected={card.id === selectedId}
                onOpen={openSubService}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

/** The catalog's own card, ordered from this partner: the cart line it makes carries their id. */
function PartnerPackage({
  card,
  group,
  partnerUserId,
  isSelected,
  onOpen,
}: {
  card: PackageCardData;
  group: Group;
  partnerUserId: string;
  isSelected: boolean;
  onOpen: (mainServiceId: string, subServiceId: string, partnerUserId?: string) => void;
}) {
  const scheduleFrom = usePackageSchedule(group.categoryId, partnerUserId);

  return (
    <PackageCard
      card={card}
      fallbackIcon={group.iconUrl}
      isSelected={isSelected}
      onSelect={() => onOpen(group.categoryId, card.id, partnerUserId)}
      onSchedule={(picked) => scheduleFrom(card, picked)}
    />
  );
}
