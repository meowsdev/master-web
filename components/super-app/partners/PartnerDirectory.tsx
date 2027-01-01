'use client';

import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Agreement02Icon } from '@hugeicons/core-free-icons';
import { catalogService } from '@/services/catalog.service';
import { usePartnerDirectory, useCategoryServices } from '@/hooks/usePartners';
import { OrderSelect } from '@/components/modals/place-order/OrderField';
import { ChipRow } from '../ChipRow';
import { categoryChipIcon } from '../CategoryChipIcon';
import { kindOf } from '../ServiceKindTabs';
import { SidebarEmpty, SidebarLoading, SidebarScroll } from '../SidebarList';
import { PartnerCard } from './PartnerCard';
import { useT } from '@/lib/i18n';
import type { ServiceKind } from '@/types/catalog.types';

const ALL = 'All';

/**
 * Who a client could hand work to: the main services of the open kind as chips, the sub-services under the
 * picked one, and the partners left after both -- the services list's Partners side, the same filters the app
 * shows behind its Partners toggle (owner, 2027-01-01).
 *
 * `kind` is the Home & Field / Digital tab above it, so the list follows the tab instead of always answering
 * digital: the backend narrows `partners/discover` by kind itself.
 *
 * A card opens that partner's page, never a chat: the page is where an order with their name on it starts.
 */
export function PartnerDirectory({
  kind,
  search,
  categoryId,
  serviceId,
  onPickCategory,
  onPickService,
  openPartnerId,
  onOpenPartner,
}: {
  kind: ServiceKind;
  search: string;
  categoryId?: string;
  serviceId?: string;
  onPickCategory: (id?: string) => void;
  onPickService: (id?: string) => void;
  /** Whose page the middle is showing, so their card reads as chosen. */
  openPartnerId: string | null;
  onOpenPartner: (userId: string) => void;
}) {
  const t = useT();

  const categories = useQuery({
    queryKey: ['partner-directory-categories'],
    queryFn: () => catalogService.getMainServices(),
    staleTime: 60_000,
  });
  const subServices = useCategoryServices(categoryId);
  const partners = usePartnerDirectory({ kind, categoryId, serviceId, search: search.trim() || undefined }, true);

  /* The chips are this kind's main services, each with the picture an admin uploaded for it. */
  const chips = useMemo(
    () =>
      (categories.data ?? [])
        .filter((category) => kindOf(category) === kind)
        .map((category) => ({ id: category.id, name: category.name, iconUrl: category.iconUrl })),
    [categories.data, kind],
  );

  return (
    <>
      <ChipRow
        label="categories"
        chips={[
          { id: ALL, label: t(ALL) },
          ...chips.map((chip) => ({ id: chip.id, label: chip.name, icon: categoryChipIcon(chip.iconUrl) })),
        ]}
        activeId={categoryId ?? ALL}
        onSelect={(id) => onPickCategory(id === ALL ? undefined : id)}
        rowClassName="px-[16px] py-[12px]"
      />

      {/* The services under the picked category. Nothing picked: there is nothing to narrow yet. */}
      {categoryId && (subServices.data?.length ?? 0) > 0 && (
        <div className="px-[16px] pb-[12px]">
          <OrderSelect
            icon={Agreement02Icon}
            placeholder={t('All services')}
            value={serviceId ?? ''}
            options={(subServices.data ?? []).map((service) => ({ value: service.id, label: service.name }))}
            onChange={(value) => onPickService(value || undefined)}
          />
        </div>
      )}

      <SidebarScroll>
        {partners.isLoading && <SidebarLoading>{t('Loading partners...')}</SidebarLoading>}
        {!partners.isLoading && (partners.data?.length ?? 0) === 0 && (
          <SidebarEmpty>{t('No partners match.')}</SidebarEmpty>
        )}
        {(partners.data ?? []).map((partner) => (
          <PartnerCard
            key={partner.userId}
            partner={partner}
            isSelected={partner.userId === openPartnerId}
            onOpen={() => onOpenPartner(partner.userId)}
          />
        ))}
      </SidebarScroll>
    </>
  );
}
