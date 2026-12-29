'use client';

import Image from 'next/image';
import { useT, useLocalizedName } from '@/lib/i18n';
import { useStaffPermissions } from '@/hooks/useStaffPermissions';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { HugeiconsIcon } from '@hugeicons/react';
import { ArrowDown01Icon, Calendar03Icon, Delete02Icon, PencilEdit01Icon, PlusSignIcon } from '@hugeicons/core-free-icons';
import { useTapToSchedule } from '@/components/modals/catalog/ScheduleDialogHost';
import { PublishToggle } from '@/components/super-app/admin/panels/PublishToggle';
import { useAction } from '@/components/super-app/admin/panels/ServiceContentEditor';
import { useAdminCatalog } from '@/components/super-app/admin/useAdminCatalog';
import { catalogService } from '@/services/catalog.service';
import { adminService } from '@/services/admin.service';
import { AdminSubService, catalogAdminService } from '@/services/catalog-admin.service';
import { useCartStore } from '@/store/useCartStore';
import { useCatalogPanelStore } from '@/store/useCatalogPanelStore';
import { useOrderPanelStore } from '@/store/useOrderPanelStore';
import { COMPANY_PROFILE_QUERY_KEY, companyProfileService } from '@/services/company-profile.service';
import { showcaseOf } from '@/lib/company-showcase';
import { orderErrorMessage } from '@/hooks/useOrderPlaceFields';
import { CatalogSubServiceCard, CatalogVariant } from '@/types/catalog.types';
import { CartBar } from './CartBar';
import { CustomCardWording, CustomServiceCard } from './CustomServiceCard';
import { Skeleton } from '@/components/ui/Skeleton';

interface ServicesTabProps {
  mainServiceId: string;
  isAuthenticated: boolean;
  onRequireAuth: () => void;
  /** Staff who manage services also see unpublished packages, with publish, edit, delete and "Add New Package". */
  canEdit?: boolean;
}

/** One package card, whether it came from the client read or the staff catalog. */
interface PackageCard {
  id: string;
  name: string;
  nameBn?: string | null;
  imageUrl?: string | null;
  startsFrom: number;
  discount: number | null;
  isPublished: boolean;
  /** Published options only: what a client can add. */
  variants: CatalogVariant[];
}

const isImageSource = (value?: string | null) => Boolean(value && /^(https?:)?\/\/|^\//.test(value));
/** "৳299.63": the cards show plain digits, as in the design. */
export const plainTaka = (amount: number) => `৳${Number(amount.toFixed(2))}`;

const fromClientCard = (service: CatalogSubServiceCard): PackageCard => ({
  id: service.id,
  name: service.name,
  nameBn: service.nameBn,
  imageUrl: service.imageUrl,
  startsFrom: service.startsFrom,
  discount: service.discount,
  isPublished: true,
  variants: service.variants,
});

function fromStaffCatalog(sub: AdminSubService): PackageCard {
  const live = sub.variants.filter((variant) => variant.isActive);
  const cheapest = live.reduce<(typeof live)[number] | null>((low, variant) => (!low || Number(variant.price) < Number(low.price) ? variant : low), null);
  const price = cheapest ? Number(cheapest.price) : Number(sub.basePrice);
  const original = cheapest?.originalPrice != null ? Number(cheapest.originalPrice) : null;
  return {
    id: sub.id,
    name: sub.name,
    nameBn: sub.nameBn,
    imageUrl: sub.imageUrl,
    startsFrom: price,
    discount: original !== null && original > price ? original - price : null,
    isPublished: sub.isActive,
    variants: live.map((variant) => ({ ...variant, priceUnit: variant.priceUnit })),
  };
}

/*
 * The "Services" tab of a main service: its packages as cards in two columns. A card opens its options on the right;
 * its Tap to Schedule opens the calendar for the cart. Everyone sees the same screen; staff with service rights also
 * publish / unpublish, edit, delete and add.
 */
export function ServicesTab({ mainServiceId, isAuthenticated, onRequireAuth, canEdit = false }: ServicesTabProps) {
  const clientRead = useQuery({
    queryKey: ['catalog-main-service', mainServiceId],
    queryFn: () => catalogService.getMainService(mainServiceId),
    staleTime: 30_000,
    enabled: !canEdit,
  });
  // Staff read the full catalog, so unpublished packages show too.
  const staffRead = useAdminCatalog({ enabled: canEdit });
  const staffMain = staffRead.mains.find((main) => main.id === mainServiceId);

  const openSubService = useCatalogPanelStore((state) => state.openSubService);
  const openCustom = useCatalogPanelStore((state) => state.openCustom);
  const selectedId = useCatalogPanelStore((state) => (state.mainServiceId === mainServiceId && state.kind === 'subService' ? state.subServiceId : null));
  const isPanelOpen = useCatalogPanelStore((state) => state.kind !== null && state.mainServiceId === mainServiceId);
  const t = useT();
  const openAdminPanel = useOrderPanelStore((state) => state.open);
  const cartLines = useCartStore((state) => state.carts[mainServiceId]);
  const addToCart = useCartStore((state) => state.add);
  const tapToSchedule = useTapToSchedule();
  const queryClient = useQueryClient();

  const remove = useMutation({
    mutationFn: (id: string) => adminService.deleteService(id),
    onSuccess: () => {
      toast.success(t('Package deleted'));
      ['catalog-main-service', 'admin-catalog-tree', 'admin-services', 'super-app-services'].forEach((key) => queryClient.invalidateQueries({ queryKey: [key] }));
    },
    onError: () => toast.error(t('The package was not deleted')),
  });
  const publish = useAction(({ id, isActive }: { id: string; isActive: boolean }) => catalogAdminService.updateSubService(id, { isActive }), 'Saved');
  // The Custom card is one design for every main service, kept in the company profile; only admins change it.
  // The Custom card's wording belongs to the company profile: an admin, or a counselor while allowed.
  const isAdmin = useStaffPermissions().canEditCompanyProfile;
  const { data: company } = useQuery({ queryKey: COMPANY_PROFILE_QUERY_KEY, queryFn: companyProfileService.get, staleTime: 5 * 60_000, retry: false });
  const saveCustomCard = useMutation({
    // Re-read the profile first and change only this part, so the rest of the showcase stays exactly as saved.
    mutationFn: async (wording: CustomCardWording) => {
      const latest = await companyProfileService.get();
      return companyProfileService.update({ showcase: { ...showcaseOf(latest.showcase), customCard: wording } });
    },
    onSuccess: (profile) => {
      queryClient.setQueryData(COMPANY_PROFILE_QUERY_KEY, profile);
      toast.success(t('The Custom card was saved: it changed on every service'));
    },
    onError: (error) => toast.error(orderErrorMessage(error, t('The Custom card was not saved'))),
  });

  const isLoading = canEdit ? staffRead.isLoading : clientRead.isLoading;
  const isError = canEdit ? !staffRead.isLoading && !staffMain : clientRead.isError || (!clientRead.isLoading && !clientRead.data);
  const fallbackIcon = canEdit ? staffMain?.iconUrl : clientRead.data?.iconUrl;
  const packages: PackageCard[] = canEdit ? (staffMain?.services ?? []).map(fromStaffCatalog) : (clientRead.data?.services ?? []).map(fromClientCard);
  // Two columns, filled left, right, left...; one column on small screens.
  const columns = [packages.filter((_, index) => index % 2 === 0), packages.filter((_, index) => index % 2 === 1)];

  /*
   * Tap to Schedule on a card: the calendar opens once this package is in the cart. A package with a single option
   * goes in by itself; with several, its options open on the right so one can be picked first.
   */
  const scheduleFrom = (card: PackageCard) => {
    if (cartLines?.some((line) => line.subServiceId === card.id)) {
      tapToSchedule(mainServiceId);
      return;
    }
    const options = card.variants.filter((variant) => variant.id);
    if (options.length === 1) {
      const [only] = options;
      addToCart(mainServiceId, {
        variantId: only.id!,
        subServiceId: card.id,
        subServiceName: card.name,
        subServiceNameBn: card.nameBn ?? null,
        variantName: only.name,
        variantNameBn: only.nameBn ?? null,
        unitPrice: Number(only.price),
        priceUnit: only.priceUnit,
        quantity: 1,
        imageUrl: only.imageUrl ?? card.imageUrl ?? null,
      });
      tapToSchedule(mainServiceId);
      return;
    }
    openSubService(mainServiceId, card.id);
    toast.info(t('Choose an option and Add it first, then Tap to Schedule'));
  };

  const renderCard = (card: PackageCard) => (
    <SubServiceCard
      key={card.id}
      card={card}
      fallbackIcon={fallbackIcon}
      isSelected={card.id === selectedId}
      onSelect={() => openSubService(mainServiceId, card.id)}
      onSchedule={() => scheduleFrom(card)}
      staff={
        canEdit
          ? {
              onEdit: () => openAdminPanel(card.id, 'adminService'),
              onDelete: () => {
                if (window.confirm(`${t('Delete')} "${card.name}"?`)) remove.mutate(card.id);
              },
              onPublish: (isActive) => publish.mutate({ id: card.id, isActive }),
            }
          : undefined
      }
    />
  );
  /*
   * Outlined action (owner, 2026-12-12): white inside, the brand's 1px gradient border, like every other outlined
   * button. globals.css gives any `border-chip bg-white` button that border and its hover by itself.
   */
  const addPackage = canEdit && (
    <button
      type="button"
      onClick={() => openAdminPanel(`new:${mainServiceId}`, 'adminService')}
      className="mx-auto mt-[24px] flex h-[40px] cursor-pointer items-center gap-[6px] rounded-[10px] border border-chip bg-white px-[16px] text-[14px] font-semibold text-ink transition-colors"
    >
      <HugeiconsIcon icon={PlusSignIcon} size={18} strokeWidth={2.5} />
      {t('Add New Package')}
    </button>
  );
  // After the packages, the Custom order card: clients open the Custom request; staff can reword its two lines.
  // Clients open the Custom request from it; admins (staff view) edit it for every main service at once.
  // Until the company profile (the card's design) has loaded, a skeleton, never the built-in look first.
  const customDesign = showcaseOf(company?.showcase).customCard;
  const customCard = (!canEdit || isAdmin) && (!company ? <div className="h-[134px] w-full animate-pulse rounded-[4px] bg-line" /> : (
    <CustomServiceCard
      design={customDesign}
      onSelect={() => openCustom(mainServiceId)}
      onSave={canEdit && isAdmin ? (wording) => saveCustomCard.mutateAsync(wording) : undefined}
    />
  ));

  return (
    <div className="flex min-h-0 min-w-0 flex-1 flex-col bg-surface">
      <div className="flex-1 overflow-y-auto px-[16px] py-[32px] md:px-[32px]">
        {isLoading ? (
          <ListSkeleton />
        ) : isError ? (
          <div className="py-[60px] text-center">
            <p className="text-[14px] font-medium text-muted">{t('The services did not load.')}</p>
            <button type="button" onClick={() => clientRead.refetch()} className="mt-[8px] cursor-pointer text-[14px] font-semibold text-primary underline">
              {t('Try again')}
            </button>
          </div>
        ) : (
          <>
            {canEdit && staffMain && !staffMain.isActive && (
              <p className="mb-[16px] rounded-[8px] bg-amber-50 px-[12px] py-[8px] text-[13px] font-medium text-amber-800">
                {t('This main service is unpublished, so clients see nothing from it.')}
              </p>
            )}
            {/* Phones: one column. */}
            <div className="flex flex-col gap-[22px] lg:hidden">
              {packages.map(renderCard)}
              {customCard}
              {addPackage}
            </div>
            {/* Wider screens: two columns side by side, each on its own grey panel, like the design. */}
            <div className="hidden items-start gap-[34px] lg:grid lg:grid-cols-2">
              {columns.map((column, index) => (
                <div key={index} className="flex flex-col">
                  {(column.length > 0 || (index === 1 && customCard)) && (
                    <div className="flex flex-col gap-[22px]">
                      {column.map(renderCard)}
                      {index === 1 && customCard}
                    </div>
                  )}
                  {index === 1 && addPackage}
                </div>
              ))}
            </div>
        
          </>
        )}
      </div>

      {/* One Tap to Schedule: it lives in the right-hand panel; this bar only stands in while that panel is closed. */}
      {!canEdit && !isPanelOpen && <CartBar mainServiceId={mainServiceId} isAuthenticated={isAuthenticated} onRequireAuth={onRequireAuth} />}
    </div>
  );
}

interface SubServiceCardProps {
  card: PackageCard;
  fallbackIcon?: string | null;
  isSelected: boolean;
  onSelect: () => void;
  onSchedule: () => void;
  staff?: { onEdit: () => void; onDelete: () => void; onPublish: (isActive: boolean) => void };
}

const iconButton = 'flex size-[30px] cursor-pointer items-center justify-center rounded-full text-ink transition-colors hover:bg-surface';

function SubServiceCard({ card, fallbackIcon, isSelected, onSelect, onSchedule, staff }: SubServiceCardProps) {
  const t = useT();
  const l = useLocalizedName();
  const displayName = l(card.name, card.nameBn);

  return (
    <div className={`rounded-[4px] border border-line bg-white shadow-[0_1px_2px_rgba(0,0,0,0.06)] ${isSelected ? 'gradient-frame' : ''}`}>
      <button
        type="button"
        onClick={onSelect}
        aria-pressed={isSelected}
        className={`flex w-full cursor-pointer items-center gap-[12px] p-[12px] text-left ${card.isPublished ? '' : 'opacity-50'}`}
      >
        <span className="relative size-[64px] shrink-0 overflow-hidden rounded-[2px] bg-white">
          {isImageSource(card.imageUrl) ? (
            <Image src={card.imageUrl!} alt="" fill sizes="64px" unoptimized className="object-cover" />
          ) : (
            <span className="flex size-full items-center justify-center text-[28px]" aria-hidden>
              {fallbackIcon && !isImageSource(fallbackIcon) ? fallbackIcon : <Skeleton className="size-full" />}
            </span>
          )}
          {card.discount !== null && (
            <span className="absolute inset-x-0 bottom-0 truncate bg-primary px-[3px] text-[10px] font-bold leading-[14px] text-white">
              {Math.round(card.discount)} {t('BDT OFF')}
            </span>
          )}
        </span>
        <span className="flex min-w-0 flex-1 flex-col gap-[6px]">
          <span className="truncate text-[14px] font-semibold leading-[20px] tracking-[0.1px] text-ink">{displayName}</span>
          <span className="text-[14px] leading-[20px] tracking-[0.1px] text-ink">
            {t('Starts from')} <span className="font-bold text-primary">{plainTaka(card.startsFrom)}</span>
          </span>
        </span>
        <span aria-hidden className={`flex size-[14px] shrink-0 items-center justify-center rounded-full border ${isSelected ? 'border-ink' : 'border-muted'}`}>
          {isSelected && <span className="size-[8px] rounded-full bg-ink" />}
        </span>
      </button>

      <div className="flex h-[44px] items-center justify-between gap-[8px] border-t border-line px-[14px]">
        {/* Warm, like every other way into the calendar (owner, 2026-12-19). */}
        <button type="button" onClick={onSchedule} className="flex cursor-pointer items-center gap-[10px] text-brand-red">
          <HugeiconsIcon icon={Calendar03Icon} size={18} strokeWidth={1.6} />
          <span className="text-[11px] font-medium">{t('Tap to Schedule')}</span>
          <HugeiconsIcon icon={ArrowDown01Icon} size={16} strokeWidth={1.8} />
        </button>
        {staff && (
          <div className="flex items-center gap-[12px]">
            <PublishToggle isPublished={card.isPublished} onChange={staff.onPublish} />
            <button type="button" aria-label={`${t('Edit')} ${card.name}`} onClick={staff.onEdit} className={iconButton}>
              <HugeiconsIcon icon={PencilEdit01Icon} size={22} strokeWidth={1.6} />
            </button>
            <button type="button" aria-label={`${t('Delete')} ${card.name}`} onClick={staff.onDelete} className={iconButton}>
              <HugeiconsIcon icon={Delete02Icon} size={22} strokeWidth={1.6} />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

function ListSkeleton() {
  return (
    <div className="grid animate-pulse gap-[22px] lg:grid-cols-2 lg:gap-[34px]">
      {Array.from({ length: 6 }, (_, index) => (
        <div key={index} className="h-[134px] rounded-[4px] bg-panel" />
      ))}
    </div>
  );
}
