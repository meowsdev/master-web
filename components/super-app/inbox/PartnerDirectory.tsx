'use client';

import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Agreement02Icon } from '@hugeicons/core-free-icons';
import { catalogService } from '@/services/catalog.service';
import { usePartnerDirectory, useCategoryServices, useOpenDirectThread } from '@/hooks/useInbox';
import { OrderSelect } from '@/components/modals/place-order/OrderField';
import { ChipRow } from '../ChipRow';
import { categoryChipIcon } from '../CategoryChipIcon';
import { SidebarEmpty, SidebarLoading, SidebarScroll } from '../SidebarList';
import { PartnerCard } from './PartnerCard';
import { useT } from '@/lib/i18n';
import { apiErrorMessage } from '@/lib/api-error';
import type { DiscoveredPartner } from '@/services/services.service';

const ALL = 'All';

/**
 * Who a client could message: the category chips, the services under the picked one, and the partners
 * left after both — the app's Inbox directory, filter for filter (owner, 2026-12-31).
 *
 * **Only digital partners are in it today.** The backend is asked for `kind: 'DIGITAL'` always, which is
 * what the app sends: "All Partner" and "Digital Service" are the same answer until Home & Field
 * partners are added, and picking that third choice says so rather than showing an empty list.
 */
export function PartnerDirectory({
  search,
  categoryId,
  serviceId,
  onPickCategory,
  onPickService,
  onOpened,
}: {
  search: string;
  categoryId?: string;
  serviceId?: string;
  onPickCategory: (id?: string) => void;
  onPickService: (id?: string) => void;
  /** The thread is open: show it in the canvas. */
  onOpened: (conversationId: string) => void;
}) {
  const t = useT();
  const openThread = useOpenDirectThread();

  const categories = useQuery({
    queryKey: ['inbox-categories'],
    queryFn: () => catalogService.getMainServices(),
    staleTime: 60_000,
  });
  const subServices = useCategoryServices(categoryId);
  const partners = usePartnerDirectory(
    { kind: 'DIGITAL', categoryId, serviceId, search: search.trim() || undefined },
    true,
  );

  /* The chips are the digital main services, each with the picture an admin uploaded for it. */
  const chips = useMemo(
    () =>
      (categories.data ?? [])
        .filter((category) => category.kind === 'DIGITAL')
        .map((category) => ({ id: category.id, name: category.name, iconUrl: category.iconUrl })),
    [categories.data],
  );

  const message = (partner: DiscoveredPartner) => {
    openThread.mutate(
      { partnerId: partner.userId, serviceId },
      {
        onSuccess: (thread) => onOpened(thread.id),
        /* The backend's own words: a partner with no skill set cannot be filed under a service. */
        onError: (error) => toast.error(apiErrorMessage(error, t('Could not open this chat'))),
      },
    );
  };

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
            isOpening={openThread.isPending && openThread.variables?.partnerId === partner.userId}
            onMessage={() => message(partner)}
          />
        ))}
      </SidebarScroll>
    </>
  );
}

