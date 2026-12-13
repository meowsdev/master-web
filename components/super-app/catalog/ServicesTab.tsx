'use client';

import Image from 'next/image';
import { useStaffPermissions } from '@/hooks/useStaffPermissions';
import { useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { HugeiconsIcon } from '@hugeicons/react';
import { ArrowDown01Icon, Calendar03Icon, Delete02Icon, PencilEdit01Icon, PencilEdit02Icon, PlusSignIcon } from '@hugeicons/core-free-icons';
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
  const openAdminPanel = useOrderPanelStore((state) => state.open);
  const cartLines = useCartStore((state) => state.carts[mainServiceId]);
  const addToCart = useCartStore((state) => state.add);
  const tapToSchedule = useTapToSchedule();
  const queryClient = useQueryClient();

  const remove = useMutation({
    mutationFn: (id: string) => adminService.deleteService(id),
    onSuccess: () => {
      toast.success('Package deleted');
      ['catalog-main-service', 'admin-catalog-tree', 'admin-services', 'super-app-services'].forEach((key) => queryClient.invalidateQueries({ queryKey: [key] }));
    },
    onError: () => toast.error('The package was not deleted'),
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
      toast.success('The Custom card was saved: it changed on every service');
    },
    onError: (error) => toast.error(orderErrorMessage(error, 'The Custom card was not saved')),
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
        variantName: only.name,
        unitPrice: Number(only.price),
        priceUnit: only.priceUnit,
        quantity: 1,
        imageUrl: only.imageUrl ?? card.imageUrl ?? null,
      });
      tapToSchedule(mainServiceId);
      return;
    }
    openSubService(mainServiceId, card.id);
    toast.info('Choose an option and Add it first, then Tap to Schedule');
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
                if (window.confirm(`Delete "${card.name}"?`)) remove.mutate(card.id);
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
      Add New Package
    </button>
  );
  // After the packages, the Custom order card: clients open the Custom request; staff can reword its two lines.
  // Clients open the Custom request from it; admins (staff view) edit it for every main service at once.
  // Until the company profile (the card's design) has loaded, a skeleton, never the built-in look first.
  const customDesign = showcaseOf(company?.showcase).customCard;
  const customCard = (!canEdit || isAdmin) && (!company ? <div className="h-[134px] w-full animate-pulse rounded-[4px] bg-line" /> : (
    <CustomServiceCard
      title={customDesign.title}
      subtitle={customDesign.subtitle}
      color={customDesign.color}
      iconUrl={customDesign.iconUrl}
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
<<<<<<< Updated upstream
            <p className="text-[14px] font-medium text-muted">সার্ভিসগুলো লোড হয়নি।</p>
            <button type="button" onClick={() => clientRead.refetch()} className="mt-[8px] cursor-pointer text-[14px] font-semibold text-primary underline">
              আবার চেষ্টা করুন
=======
            <p className="text-[14px] font-medium text-muted">The services did not load.</p>
            <button type="button" onClick={() => clientRead.refetch()} className="mt-[8px] cursor-pointer text-[14px] font-semibold text-primary underline">
              Try again
>>>>>>> Stashed changes
            </button>
          </div>
        ) : (
          <>
            {canEdit && staffMain && !staffMain.isActive && (
              <p className="mb-[16px] rounded-[8px] bg-amber-50 px-[12px] py-[8px] text-[13px] font-medium text-amber-800">
<<<<<<< Updated upstream
                এই main service unpublished, তাই client এর কিছুই দেখতে পায় না।
=======
                This main service is unpublished, so clients see nothing from it.
>>>>>>> Stashed changes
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
  return (
    <div className={`rounded-[4px] border border-line bg-white shadow-[0_1px_2px_rgba(0,0,0,0.06)] ${isSelected ? 'gradient-frame' : ''}`}>
      <button
        type="button"
        onClick={onSelect}
        aria-pressed={isSelected}
        className={`flex w-full cursor-pointer items-center gap-[12px] p-[12px] text-left ${card.isPublished ? '' : 'opacity-50'}`}
      >
        <span className="relative size-[64px] shrink-0 overflow-hidden rounded-[2px] bg-gradient-to-b from-secondary to-surface">
          {isImageSource(card.imageUrl) ? (
            <Image src={card.imageUrl!} alt="" fill sizes="64px" unoptimized className="object-cover" />
          ) : (
            <span className="flex size-full items-center justify-center text-[28px]" aria-hidden>
              {fallbackIcon && !isImageSource(fallbackIcon) ? fallbackIcon : <Skeleton className="size-full" />}
            </span>
          )}
          {card.discount !== null && (
            <span className="absolute inset-x-0 bottom-0 truncate bg-primary px-[3px] text-[10px] font-bold leading-[14px] text-white">
              {Math.round(card.discount)} BDT OFF
            </span>
          )}
        </span>
        <span className="flex min-w-0 flex-1 flex-col gap-[6px]">
          <span className="truncate text-[14px] font-semibold leading-[20px] tracking-[0.1px] text-ink">{card.name}</span>
          <span className="text-[14px] leading-[20px] tracking-[0.1px] text-ink">
            Starts from <span className="font-bold text-primary">{plainTaka(card.startsFrom)}</span>
          </span>
        </span>
        <span aria-hidden className={`flex size-[14px] shrink-0 items-center justify-center rounded-full border ${isSelected ? 'border-ink' : 'border-muted'}`}>
          {isSelected && <span className="size-[8px] rounded-full bg-ink" />}
        </span>
      </button>

      <div className="flex h-[44px] items-center justify-between gap-[8px] border-t border-line px-[14px]">
        <button type="button" onClick={onSchedule} className="flex cursor-pointer items-center gap-[10px] text-ink">
          <HugeiconsIcon icon={Calendar03Icon} size={18} strokeWidth={1.6} />
          <span className="text-[11px] font-medium text-ink">Tap to Schedule</span>
          <HugeiconsIcon icon={ArrowDown01Icon} size={16} strokeWidth={1.8} />
        </button>
        {staff && (
          <div className="flex items-center gap-[12px]">
            <PublishToggle isPublished={card.isPublished} onChange={staff.onPublish} />
            <button type="button" aria-label={`Edit ${card.name}`} onClick={staff.onEdit} className={iconButton}>
              <HugeiconsIcon icon={PencilEdit01Icon} size={22} strokeWidth={1.6} />
            </button>
            <button type="button" aria-label={`Delete ${card.name}`} onClick={staff.onDelete} className={iconButton}>
              <HugeiconsIcon icon={Delete02Icon} size={22} strokeWidth={1.6} />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

/** The Custom card's two lines as an admin saves them; blank = the standard wording. */
interface CustomCardWording {
  title: string;
  subtitle: string;
  /** #RRGGBB; null = white. */
  color: string | null;
  /** An uploaded picture; null = the standard pencil icon. */
  iconUrl: string | null;
}

const CUSTOM_ICON_MAX_BYTES = 5 * 1024 * 1024;

/** The card's 64px picture: the admin's upload, or the standard pencil on the soft tint, exactly as before. */
function CustomCardIcon({ iconUrl }: { iconUrl?: string | null }) {
  return (
    <span className="relative flex size-[64px] shrink-0 items-center justify-center overflow-hidden rounded-[2px] bg-gradient-to-b from-secondary to-surface text-primary transition-transform duration-200 group-hover:scale-105">
      {isImageSource(iconUrl) ? (
        <Image src={iconUrl!} alt="" fill sizes="64px" unoptimized className="object-cover" />
      ) : (
        <HugeiconsIcon icon={PencilEdit02Icon} size={28} strokeWidth={1.6} />
      )}
    </span>
  );
}

const HEX_COLOR = /^#[0-9a-fA-F]{6}$/;
/** The card's background: the admin's colour when it is a valid #RRGGBB, else white. */
const cardBackground = (color: string | null | undefined) => (color && HEX_COLOR.test(color) ? color : '#FFFFFF');
/** True for a dark background (relative luminance below the midpoint), where the card's text turns white to stay readable. */
const isDarkBackground = (color: string | null | undefined) => {
  if (!color || !HEX_COLOR.test(color)) return false;
  const [r, g, b] = [1, 3, 5].map((at) => {
    const channel = parseInt(color.slice(at, at + 2), 16) / 255;
    return channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b < 0.4;
};

const CUSTOM_TITLE_MAX = 60;
const CUSTOM_SUBTITLE_MAX = 100;
const DEFAULT_CUSTOM_TITLE = 'Not in the list? Place a Custom order';

/*
 * After the packages: for a problem the list does not have. Laid out exactly like a package card (two lines beside the
 * 64px picture, then the 44px Tap to Schedule bar), so the two sit level in the list. Clients: the whole card opens
 * the Custom request. Staff with service rights: a pencil rewords the two lines for this main service; left blank, the
 * standard lines show. The standard lines match the backend: the visit is free, the partner sends a price after it,
 * and rejecting that price cancels the order with nothing to pay. Wording an admin writes must stay just as true.
 */
function CustomServiceCard({ title, subtitle, color, iconUrl, onSelect, onSave }: {
  title?: string | null;
  subtitle?: string | null;
  /** Its background, #RRGGBB; none = white. */
  color?: string | null;
  /** Its picture; none = the standard icon. */
  iconUrl?: string | null;
  onSelect: () => void;
  /** Staff only: saves new wording (blank = standard). */
  onSave?: (wording: CustomCardWording) => Promise<unknown>;
}) {
  const [isEditing, setIsEditing] = useState(false);
  if (isEditing && onSave) {
    return <CustomCardEditor title={title ?? ''} subtitle={subtitle ?? ''} color={color ?? ''} iconUrl={iconUrl ?? null} onSave={onSave} onClose={() => setIsEditing(false)} />;
  }
  // Staff open the editor from the card; clients open the Custom request.
  const open = onSave ? () => setIsEditing(true) : onSelect;
  // Any colour an admin picks stays readable: dark backgrounds get white text.
  const textTone = isDarkBackground(color) ? 'text-white' : 'text-ink';
  return (
    <div style={{ backgroundColor: cardBackground(color) }} className="group w-full rounded-[4px] border border-line shadow-[0_1px_2px_rgba(0,0,0,0.06)] transition-all duration-200 gradient-frame-hover hover:shadow-md">
      <button type="button" onClick={open} className="flex w-full cursor-pointer items-center gap-[12px] p-[12px] text-left focus-visible:outline-none">
        <CustomCardIcon iconUrl={iconUrl} />
        <span className="flex min-w-0 flex-1 flex-col gap-[6px]">
          <span className={`truncate text-[14px] font-semibold leading-[20px] tracking-[0.1px] ${textTone}`}>{title?.trim() || DEFAULT_CUSTOM_TITLE}</span>
          <span className={`truncate text-[13px] leading-[20px] ${textTone}`}>
            {subtitle?.trim() || (
              <>
                Visit <span className={`font-bold ${textTone === 'text-white' ? 'text-white' : 'text-primary'}`}>free</span> · no charge if you do not like the price
              </>
            )}
          </span>
        </span>
      </button>

      <div className={`flex h-[44px] items-center justify-between gap-[8px] border-t border-line px-[14px] ${textTone}`}>
        <button type="button" onClick={open} className={`flex cursor-pointer items-center gap-[10px] ${textTone}`}>
          <HugeiconsIcon icon={Calendar03Icon} size={18} strokeWidth={1.6} />
          <span className="text-[11px] font-medium">Tap to Schedule</span>
          <HugeiconsIcon icon={ArrowDown01Icon} size={16} strokeWidth={1.8} />
        </button>
        {onSave && (
          <button type="button" aria-label="Edit Custom card" title="Change the Custom card (on every service)" onClick={() => setIsEditing(true)} className={iconButton}>
            <HugeiconsIcon icon={PencilEdit01Icon} size={22} strokeWidth={1.6} />
          </button>
        )}
      </div>
    </div>
  );
}

/** Admin: the Custom card for every main service: its picture, two lines (with how long each may be) and background. */
function CustomCardEditor({ title, subtitle, color, iconUrl, onSave, onClose }: { title: string; subtitle: string; color: string; iconUrl: string | null; onSave: (wording: CustomCardWording) => Promise<unknown>; onClose: () => void }) {
  const [draftTitle, setDraftTitle] = useState(title);
  const [draftSubtitle, setDraftSubtitle] = useState(subtitle);
  // '' = white (no colour saved).
  const [draftColor, setDraftColor] = useState(color);
  const isColorValid = draftColor === '' || HEX_COLOR.test(draftColor);
  // The picture: uploaded as soon as it is picked (like a profile photo), saved with the rest on Save.
  const [draftIcon, setDraftIcon] = useState(iconUrl);
  const [isUploading, setIsUploading] = useState(false);
  const iconInput = useRef<HTMLInputElement>(null);
  const pickIcon = async (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      toast.error('Only a picture can be used');
      return;
    }
    if (file.size > CUSTOM_ICON_MAX_BYTES) {
      toast.error('The picture cannot be larger than 5MB');
      return;
    }
    setIsUploading(true);
    try {
      setDraftIcon(await adminService.uploadServicePicture(file));
    } catch (error) {
      toast.error(orderErrorMessage(error, 'The picture was not uploaded'));
    } finally {
      setIsUploading(false);
    }
  };
  const [isSaving, setIsSaving] = useState(false);
  const save = async (wording: CustomCardWording) => {
    setIsSaving(true);
    try {
      await onSave(wording);
      onClose();
    } catch {
      // useAction already showed the error; the form stays open to try again.
    } finally {
      setIsSaving(false);
    }
  };
  const field = 'w-full rounded-[8px] border border-line bg-white px-[10px] py-[8px] text-[14px] text-ink outline-none focus:border-primary';
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        if (!isColorValid) return;
        if (!isColorValid || isUploading) return;
        void save({ title: draftTitle.trim(), subtitle: draftSubtitle.trim(), color: draftColor || null, iconUrl: draftIcon });
      }}
      style={{ backgroundColor: cardBackground(isColorValid ? draftColor : color) }}
      className="gradient-frame flex w-full flex-col gap-[10px] rounded-[4px] border border-line p-[12px]"
    >
      <p className="text-[14px] font-semibold text-ink">Custom card (the same on every service)</p>
      {/* The picture beside the two lines, shown as the card will show it. */}
      <div className="group flex items-center gap-[12px]">
        <CustomCardIcon iconUrl={draftIcon} />
        <div className="flex flex-col gap-[6px]">
          <span className="text-[12px] font-medium text-muted">Icon (a picture; square looks best)</span>
          <div className="flex flex-wrap gap-[8px]">
            <input
              ref={iconInput}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              className="hidden"
              onChange={(event) => {
                void pickIcon(event.target.files?.[0]);
                event.target.value = '';
              }}
            />
            <button type="button" onClick={() => iconInput.current?.click()} disabled={isUploading || isSaving} className="h-[40px] cursor-pointer rounded-[10px] border border-chip bg-white px-[12px] text-[14px] font-semibold text-ink disabled:cursor-not-allowed disabled:opacity-50">
              {isUploading ? 'Uploading...' : draftIcon ? 'Change the picture' : 'Upload a picture'}
            </button>
            <button type="button" onClick={() => setDraftIcon(null)} disabled={!draftIcon || isUploading} className="h-[40px] cursor-pointer rounded-[10px] border border-chip bg-white px-[12px] text-[14px] font-semibold text-ink disabled:cursor-not-allowed disabled:opacity-50">
              Default icon
            </button>
          </div>
        </div>
      </div>
      <label className="flex flex-col gap-[4px] text-[12px] font-medium text-muted">
        <span className="flex justify-between">
          Header (first line) <span>{draftTitle.length}/{CUSTOM_TITLE_MAX}</span>
        </span>
        <input value={draftTitle} onChange={(event) => setDraftTitle(event.target.value)} maxLength={CUSTOM_TITLE_MAX} placeholder={DEFAULT_CUSTOM_TITLE} className={field} />
      </label>
      <label className="flex flex-col gap-[4px] text-[12px] font-medium text-muted">
        <span className="flex justify-between">
          Sub-header (second line) <span>{draftSubtitle.length}/{CUSTOM_SUBTITLE_MAX}</span>
        </span>
        <input value={draftSubtitle} onChange={(event) => setDraftSubtitle(event.target.value)} maxLength={CUSTOM_SUBTITLE_MAX} placeholder="Visit free · no charge if you do not like the price" className={field} />
      </label>
      {/* The background: any colour (picker or #RRGGBB); the form itself shows it live. */}
      <div className="flex flex-col gap-[4px] text-[12px] font-medium text-muted">
        Background colour
        <div className="flex items-center gap-[8px]">
          <input
            type="color"
            value={HEX_COLOR.test(draftColor) ? draftColor : '#ffffff'}
            onChange={(event) => setDraftColor(event.target.value.toUpperCase())}
            aria-label="Pick a background colour"
            className="h-[40px] w-[48px] shrink-0 cursor-pointer rounded-[8px] border border-line bg-white p-[3px]"
          />
          <input
            value={draftColor}
            onChange={(event) => setDraftColor(event.target.value.trim().toUpperCase())}
            maxLength={7}
            placeholder="#FFFFFF (white)"
            aria-invalid={!isColorValid}
            className={`${field} max-w-[150px] font-mono ${isColorValid ? '' : 'border-[#d64545]'}`}
          />
          <button type="button" onClick={() => setDraftColor('')} disabled={draftColor === ''} className="h-[40px] cursor-pointer rounded-[10px] border border-chip bg-white px-[12px] text-[14px] font-semibold text-ink disabled:cursor-not-allowed disabled:opacity-50">
            White
          </button>
        </div>
        {!isColorValid && <span className="text-[#d64545]">Give the colour as #RRGGBB, for example #FFFBE7</span>}
        <span>Use a light colour so the text stays easy to read.</span>
      </div>
      <p className="text-[12px] font-medium text-muted">Left empty, the standard wording shows. What you write has to be true: the visit is free, the price comes after the visit, and there is no charge if the price is turned down.</p>
      <div className="flex flex-wrap justify-end gap-[8px]">
        <button type="button" onClick={() => void save({ title: '', subtitle: '', color: null, iconUrl: null })} disabled={isSaving || isUploading || (!title && !subtitle && !color && !iconUrl)} className="h-[40px] cursor-pointer rounded-[10px] border border-chip bg-white px-[14px] text-[14px] font-semibold text-ink disabled:cursor-not-allowed disabled:opacity-50">
          Back to standard
        </button>
        <button type="button" onClick={onClose} disabled={isSaving} className="h-[40px] cursor-pointer rounded-[10px] border border-chip bg-white px-[14px] text-[14px] font-semibold text-ink">
          Cancel
        </button>
        <button type="submit" disabled={isSaving || isUploading || !isColorValid} className="h-[40px] cursor-pointer rounded-[10px] bg-primary px-[16px] text-[14px] font-semibold text-white hover:bg-primary/90 disabled:bg-primary-disabled">
          {isSaving ? 'Saving...' : 'Save'}
        </button>
      </div>
    </form>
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
