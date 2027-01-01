'use client';

import Image from 'next/image';
import { useT, useLocalizedName, translate } from '@/lib/i18n';
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { toast } from 'sonner';
import { HugeiconsIcon } from '@hugeicons/react';
import { CheckmarkCircle02Icon, Delete02Icon, InformationCircleIcon, MinusSignIcon, PencilEdit01Icon, PlusSignIcon } from '@hugeicons/core-free-icons';
import { SidePanelShell } from '@/components/modals/SidePanelShell';
import { DetailsTab, useAction } from '@/components/super-app/admin/panels/ServiceContentEditor';
import { PublishToggle } from '@/components/super-app/admin/panels/PublishToggle';
import { useAdminCatalog } from '@/components/super-app/admin/useAdminCatalog';
import { useStaffPermissions } from '@/hooks/useStaffPermissions';
import { catalogService } from '@/services/catalog.service';
import { catalogAdminService } from '@/services/catalog-admin.service';
import { useCartStore } from '@/store/useCartStore';
import { CatalogVariant } from '@/types/catalog.types';
import { PriceUnit } from '@/types/service.types';
import { MainServiceInfo, useMainServiceView } from './MainServiceDetailsPanel';
import { ScheduleCta } from './ScheduleCta';
import { Skeleton } from '@/components/ui/Skeleton';
import { PicturePicker } from '@/components/super-app/admin/PicturePicker';

interface SubServiceDetailsPanelProps {
  mainServiceId: string;
  subServiceId: string;
  /**
   * Opened from a partner's page (owner, 2027-01-01): the same package at the same prices, ordered from them.
   * It rides with the cart line, so the checkout knows whose order this is.
   */
  partnerUserId?: string | null;
  onClose: () => void;
}

/** Most a single option can be ordered at once, by how it is priced (the backend enforces the same limits). */
const MAX_QUANTITY = { FIXED: 1, PER_UNIT: 10, PER_SQFT: 10_000 } as const;
const isImageSource = (value?: string | null) => Boolean(value && /^(https?:)?\/\/|^\//.test(value));
/** "৳500": option prices keep plain digits. */
const plainTaka = (amount: number) => `৳${Number(amount.toFixed(2)).toLocaleString('en-US')}`;
const unitLabel = (unit: PriceUnit) => (unit === 'PER_SQFT' ? `/ ${translate('sqft')}` : unit === 'PER_UNIT' ? `/ ${translate('per')}` : '');

/** What the panel shows of a package: from the client read, or (for staff) the full catalog with unpublished options. */
interface PackageView {
  id: string;
  name: string;
  nameBn?: string | null;
  imageUrl?: string | null;
  description?: string | null;
  /** The package's own notes or disclaimer. */
  packageDetails?: string | null;
  variants: OptionView[];
}
type OptionView = CatalogVariant & { isActive?: boolean };

/*
 * Right-hand panel of one package (sub-service), top to bottom: its options as cards (quantity, Add), the package's own
 * notes or disclaimer, then its main service's rating, Overview, FAQ, How to Order, Review and Details. Tap to Schedule
 * (ScheduleCta) stays pinned at the bottom. Staff see the same panel with publish, edit and delete.
 */
export function SubServiceDetailsPanel({ mainServiceId, subServiceId, partnerUserId = null, onClose }: SubServiceDetailsPanelProps) {
  const { canManageServices: canEdit } = useStaffPermissions();
  const clientRead = useQuery({
    queryKey: ['catalog-sub-service', subServiceId],
    queryFn: () => catalogService.getSubService(subServiceId),
    staleTime: 30_000,
    enabled: !canEdit,
  });
  const staffRead = useAdminCatalog({ enabled: canEdit });
  const staffSub = staffRead.mains.flatMap((main) => main.services).find((sub) => sub.id === subServiceId);
  const main = useMainServiceView(mainServiceId);

  const view: PackageView | undefined = canEdit
    ? staffSub && {
        id: staffSub.id,
        name: staffSub.name,
        nameBn: staffSub.nameBn,
        imageUrl: staffSub.imageUrl,
        description: staffSub.description,
        packageDetails: staffSub.details,
        variants: staffSub.variants,
      }
    : clientRead.data && { ...clientRead.data, name: clientRead.data.name };
  const isLoading = canEdit ? staffRead.isLoading : clientRead.isLoading;
  const t = useT();
  const l = useLocalizedName();
  const optionCount = view?.variants.filter((variant) => variant.id && variant.isActive !== false).length ?? 0;

  return (
    <SidePanelShell
      title={view ? l(view.name, view.nameBn) : <Skeleton className="h-[18px] w-[150px] rounded-[4px]" />}
      titleNote={view ? `( ${optionCount} ${optionCount === 1 ? t('Option') : t('Options')} ${t('available')})` : undefined}
      onClose={onClose}
      footer={<ScheduleCta mainServiceId={mainServiceId} />}
    >
      {isLoading ? (
        <div className="grid grid-cols-2 gap-[14px]">
          <Skeleton className="h-[280px] rounded-[14px]" />
          <Skeleton className="h-[280px] rounded-[14px]" />
        </div>
      ) : !view ? (
        <div className="py-[40px] text-center">
          <p className="text-[14px] text-muted">{t('This service is not available right now.')}</p>
          {!canEdit && (
            <button type="button" onClick={() => clientRead.refetch()} className="mt-[8px] cursor-pointer font-semibold text-primary underline">{t('Try again')}</button>
          )}
        </div>
      ) : (
        <div className="flex flex-col gap-[24px] pb-[8px]">
          <Options key={view.id} view={view} mainServiceId={mainServiceId} partnerUserId={partnerUserId} canEdit={canEdit} />
          <PackageNotes view={view} canEdit={canEdit} />
          {main.data && (
            <>
              <div className="h-px bg-surface" />
              <MainServiceInfo key={main.data.id} data={main.data} embedded />
            </>
          )}
        </div>
      )}
    </SidePanelShell>
  );
}

function Options({ view, mainServiceId, partnerUserId, canEdit }: { view: PackageView; mainServiceId: string; partnerUserId: string | null; canEdit: boolean }) {
  const t = useT();
  const [isAdding, setIsAdding] = useState(false);
  const remove = useAction((id: string) => catalogAdminService.deleteVariant(id), 'Option deleted');
  const publish = useAction(({ id, isActive }: { id: string; isActive: boolean }) => catalogAdminService.updateVariant(id, { isActive }), 'Saved');
  // An older package without options shows its base price to clients; staff add real options instead.
  const variants = view.variants.filter((variant) => variant.id || !canEdit);
  // A package keeps at least one option: the last one can be unpublished, not deleted.
  const isLastOption = variants.length <= 1;

  return (
    <section aria-label={t('Options')}>
      <p className="mb-[10px] text-[13px] font-semibold uppercase tracking-[0.6px] text-muted">{t('Choose an option')}</p>
      <div className="grid grid-cols-2 gap-[14px]">
        {variants.map((variant) => (
          <VariantCard
            key={variant.id ?? variant.name}
            variant={variant}
            subService={view}
            mainServiceId={mainServiceId}
            partnerUserId={partnerUserId}
            staff={
              canEdit && variant.id
                ? {
                    canDelete: !isLastOption,
                    onDelete: () => {
                      if (window.confirm(`Delete "${variant.name}"?`)) remove.mutate(variant.id!);
                    },
                    onPublish: (isActive) => publish.mutate({ id: variant.id!, isActive }),
                  }
                : undefined
            }
          />
        ))}
        {canEdit &&
          (isAdding ? (
            <VariantForm subServiceId={view.id} packageImageUrl={view.imageUrl} onDone={() => setIsAdding(false)} />
          ) : (
            <button
              type="button"
              onClick={() => setIsAdding(true)}
              aria-label={t('Add an option')}
              className="group flex min-h-[240px] cursor-pointer items-center justify-center rounded-[14px] border border-dashed border-chip bg-white transition-shadow hover:shadow-[0_4px_14px_rgba(32,41,57,0.08)]"
            >
              {/* The + alone in a 1px gradient ring over nothing (owner, 2026-12-18); plus-outline draws 2px and a glow. */}
              <span style={{ borderWidth: 1, filter: 'none' }} className="plus-outline flex size-[48px] items-center justify-center rounded-full transition-transform duration-200 group-hover:scale-105">
                <HugeiconsIcon icon={PlusSignIcon} size={24} strokeWidth={2} />
              </span>
            </button>
          ))}
      </div>
    </section>
  );
}

/* The package's own notes or disclaimer, under its options. Staff edit it in place; clients see it only when set. */
function PackageNotes({ view, canEdit }: { view: PackageView; canEdit: boolean }) {
  const t = useT();
  const [isEditing, setIsEditing] = useState(false);
  const notes = view.packageDetails?.trim();
  if (!canEdit && !notes && !view.description) return null;

  return (
    <section className="rounded-[14px] border border-line bg-white p-[16px]">
      <div className="mb-[8px] flex items-center justify-between gap-[8px]">
        <p className="flex items-center gap-[8px] text-[15px] font-semibold text-ink">
          <HugeiconsIcon icon={InformationCircleIcon} size={20} className="text-muted" />
          {t('About this package')}
        </p>
        {canEdit && (
          <button
            type="button"
            onClick={() => setIsEditing((value) => !value)}
            className="flex cursor-pointer items-center gap-[4px] rounded-full px-[10px] py-[4px] text-[13px] font-semibold text-primary transition-colors hover:bg-surface"
          >
            {isEditing ? (
              t('Done')
            ) : (
              <>
                <HugeiconsIcon icon={PencilEdit01Icon} size={16} strokeWidth={1.8} /> {t('Edit')}
              </>
            )}
          </button>
        )}
      </div>
      {isEditing ? (
        <DetailsTab kind="sub" id={view.id} details={view.packageDetails ?? ''} />
      ) : (
        <>
          {view.description && <p className="text-[14px] leading-relaxed text-ink">{view.description}</p>}
          {notes ? (
            <p className={`whitespace-pre-line text-[14px] leading-relaxed text-ink ${view.description ? 'mt-[8px] border-t border-line pt-[8px]' : ''}`}>{notes}</p>
          ) : (
            canEdit && <p className="text-[13px] text-muted">{t('This package has no details or disclaimer of its own yet. Press Edit to write them.')}</p>
          )}
        </>
      )}
    </section>
  );
}

const iconButton = 'flex size-[30px] cursor-pointer items-center justify-center rounded-full text-ink transition-colors hover:bg-surface disabled:cursor-not-allowed disabled:opacity-30';
const stepButton = 'flex size-[28px] cursor-pointer items-center justify-center rounded-full text-ink transition-colors hover:bg-surface disabled:cursor-not-allowed disabled:opacity-30';

interface VariantCardProps {
  variant: OptionView;
  subService: PackageView;
  mainServiceId: string;
  /** The partner whose page this was opened from, or null when it is the catalog's own listing. */
  partnerUserId: string | null;
  /** Staff only: publish switch, edit, and delete (off for the last option). */
  staff?: { canDelete: boolean; onDelete: () => void; onPublish: (isActive: boolean) => void };
}

function VariantCard({ variant, subService, mainServiceId, partnerUserId, staff }: VariantCardProps) {
  const addToCart = useCartStore((state) => state.add);
  const setCartQuantity = useCartStore((state) => state.setQuantity);
  const removeFromCart = useCartStore((state) => state.remove);
  const inCart = useCartStore((state) => state.carts[mainServiceId]?.find((line) => line.variantId === variant.id));
  const [quantity, setQuantity] = useState(1);
  const [isEditing, setIsEditing] = useState(false);
  const isCountable = variant.priceUnit !== 'FIXED';
  const max = MAX_QUANTITY[variant.priceUnit] ?? 1;
  const price = Number(variant.price);
  const original = variant.originalPrice != null ? Number(variant.originalPrice) : null;
  const percentOff = original && original > price ? Math.round(((original - price) / original) * 100) : null;
  const t = useT();
  const l = useLocalizedName();
  const unit = unitLabel(variant.priceUnit);
  const picture = variant.imageUrl ?? subService.imageUrl;
  const isPublished = variant.isActive !== false;
  const displayVariantName = l(variant.name, variant.nameBn);
  const displaySubServiceName = l(subService.name, subService.nameBn);

  if (isEditing && variant.id) return <VariantForm subServiceId={subService.id} packageImageUrl={subService.imageUrl} variant={variant} onDone={() => setIsEditing(false)} />;

  const add = () => {
    if (!variant.id) {
      toast.error(t('This option cannot be ordered right now.'));
      return;
    }
    addToCart(mainServiceId, {
      variantId: variant.id,
      subServiceId: subService.id,
      subServiceName: subService.name,
      subServiceNameBn: subService.nameBn ?? null,
      variantName: variant.name,
      variantNameBn: variant.nameBn ?? null,
      unitPrice: price,
      priceUnit: variant.priceUnit,
      quantity: isCountable ? quantity : 1,
      imageUrl: picture ?? null,
    }, partnerUserId ?? undefined);
    toast.success(`${displaySubServiceName} (${displayVariantName}) ${t('added to the cart')}`);
  };
  // In the cart the stepper changes the cart itself; before that it only sets how many to add.
  const shown = inCart ? inCart.quantity : quantity;
  const change = (next: number) => {
    const value = Math.min(max, Math.max(1, next));
    if (inCart && variant.id) setCartQuantity(mainServiceId, variant.id, value);
    else setQuantity(value);
  };

  return (
    <article
      className={`flex flex-col overflow-hidden rounded-[14px] border bg-white transition-shadow hover:shadow-[0_4px_14px_rgba(32,41,57,0.08)] ${
        inCart ? 'gradient-frame border-transparent [--frame-inset:0px]' : 'border-line'
      }`}
    >
      {/* White behind the picture, never a tint: a colour here shows through while the image loads and behind the
          skeleton, and a skeleton is black and white only (owner, 2026-12-19). */}
      <div className={`relative aspect-[4/3] w-full bg-white ${isPublished ? '' : 'opacity-50'}`}>
        {isImageSource(picture) ? (
          <Image src={picture!} alt="" fill sizes="260px" unoptimized className="object-cover" />
        ) : (
          // No picture uploaded yet: a skeleton, never a built-in wrench (owner's rule).
          <Skeleton className="size-full" />
        )}
        {percentOff !== null && (
          <span className="absolute left-[8px] top-[8px] rounded-full bg-primary px-[8px] py-[2px] text-[11px] font-bold text-white">{percentOff}% {t('OFF')}</span>
        )}
        {inCart && (
          <span className="absolute right-[8px] top-[8px] flex items-center gap-[4px] rounded-full bg-primary px-[8px] py-[2px] text-[11px] font-bold text-white">
            <HugeiconsIcon icon={CheckmarkCircle02Icon} size={12} strokeWidth={2.2} /> {t('In cart')}
          </span>
        )}
        {!isPublished && <span className="absolute right-[8px] top-[8px] rounded-full bg-ink px-[8px] py-[2px] text-[11px] font-bold text-white">{t('Unpublished')}</span>}
      </div>

      <div className="flex flex-1 flex-col gap-[6px] p-[12px]">
        <p className="line-clamp-2 text-[15px] font-semibold leading-snug text-ink">{displayVariantName}</p>
        <p className="flex flex-wrap items-baseline gap-x-[6px]">
          <span className="text-[18px] font-bold text-primary">{plainTaka(price)}</span>
          {original !== null && original > price && <span className="text-[13px] text-muted line-through">{plainTaka(original)}</span>}
          {unit && <span className="text-[12px] text-muted">{unit}</span>}
        </p>

        <div className="mt-auto flex items-center gap-[8px] pt-[6px]">
          {isCountable && (
            <div className="flex h-[34px] items-center rounded-full border border-line px-[2px]">
              <button type="button" aria-label={t('Fewer')} disabled={shown <= 1} onClick={() => change(shown - 1)} className={stepButton}>
                <HugeiconsIcon icon={MinusSignIcon} size={14} strokeWidth={2} />
              </button>
              <span className="min-w-[20px] text-center text-[14px] font-semibold text-ink">{shown}</span>
              <button type="button" aria-label={t('More')} disabled={shown >= max} onClick={() => change(shown + 1)} className={stepButton}>
                <HugeiconsIcon icon={PlusSignIcon} size={14} strokeWidth={2} />
              </button>
            </div>
          )}
          {inCart ? (
            <button
              type="button"
              onClick={() => {
                removeFromCart(mainServiceId, variant.id!);
                setQuantity(1);
              }}
              className="flex h-[34px] flex-1 cursor-pointer items-center justify-center gap-[4px] rounded-full border border-line text-[13px] font-semibold text-[#d64545] transition-colors hover:bg-[#fdecec]"
            >
              <HugeiconsIcon icon={Delete02Icon} size={14} /> {t('Remove')}
            </button>
          ) : (
            <button
              type="button"
              onClick={add}
              disabled={!isPublished}
              className="btn-warm h-[34px] flex-1 cursor-pointer rounded-full text-[14px] font-semibold text-white transition-transform hover:scale-[1.02] disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:scale-100"
            >
              {t('Add')}
            </button>
          )}
        </div>
      </div>

      {staff && (
        <div className="flex items-center justify-between gap-[6px] border-t border-line bg-surface px-[10px] py-[6px]">
          <PublishToggle isPublished={isPublished} onChange={staff.onPublish} />
          <div className="flex items-center gap-[2px]">
            <button type="button" aria-label={`${t('Edit')} ${variant.name}`} onClick={() => setIsEditing(true)} className={iconButton}>
              <HugeiconsIcon icon={PencilEdit01Icon} size={17} strokeWidth={1.7} />
            </button>
            <button
              type="button"
              aria-label={`${t('Delete')} ${variant.name}`}
              disabled={!staff.canDelete}
              title={staff.canDelete ? undefined : t('There must be at least one option. Unpublish it to hide it.')}
              onClick={staff.onDelete}
              className={iconButton}
            >
              <HugeiconsIcon icon={Delete02Icon} size={17} strokeWidth={1.7} />
            </button>
          </div>
        </div>
      )}
    </article>
  );
}

const fieldClass = 'w-full rounded-[6px] border border-line px-[8px] py-[6px] text-[14px] text-ink outline-none focus:border-primary';

/*
 * Staff only: one option's picture, name, price, old price and unit, in the card's place. Without a variant it adds
 * a new one. The picture is the option's own; left empty it keeps falling back to the package's, which is what the
 * "Standard" option created with every package does (owner, 2026-12-19).
 */
function VariantForm({ subServiceId, packageImageUrl, variant, onDone }: { subServiceId: string; packageImageUrl?: string | null; variant?: CatalogVariant; onDone: () => void }) {
  const t = useT();
  const [imageUrl, setImageUrl] = useState(variant?.imageUrl ?? '');
  const [name, setName] = useState(variant?.name ?? '');
  const [nameBn, setNameBn] = useState(variant?.nameBn ?? '');
  const [price, setPrice] = useState(variant ? String(Number(variant.price)) : '');
  const [originalPrice, setOriginalPrice] = useState(variant?.originalPrice != null ? String(Number(variant.originalPrice)) : '');
  // How the price is counted is the package's setting, not this option's (owner, 2026-12-30): it is not asked here.
  // Empty picture means "no picture of its own": the card then shows the package's (VariantCard's `picture`).
  const body = { name: name.trim(), nameBn: nameBn.trim() || null, imageUrl: imageUrl.trim() || null, price: Number(price), originalPrice: originalPrice ? Number(originalPrice) : null };
  const save = useAction(
    () => (variant?.id ? catalogAdminService.updateVariant(variant.id, body) : catalogAdminService.createVariant({ ...body, serviceId: subServiceId })),
    variant ? t('Option saved') : t('Option added'),
  );
  const isValid = name.trim() !== '' && price !== '' && Number(price) >= 0;

  return (
    <form
      className="flex flex-col gap-[6px] rounded-[14px] border border-primary bg-white p-[12px]"
      onSubmit={(event) => {
        event.preventDefault();
        if (isValid) save.mutate(undefined, { onSuccess: onDone });
      }}
    >
      <p className="text-[14px] font-semibold text-ink">{t(variant ? 'Edit option' : 'New option')}</p>
      <PicturePicker shape="card" value={imageUrl} onChange={setImageUrl} inherited={packageImageUrl} inheritedFrom="package" />
      <input value={name} onChange={(event) => setName(event.target.value)} maxLength={100} placeholder={t('Name (for example: 1 - 1.5 Ton)')} className={fieldClass} />
      <input value={nameBn} onChange={(event) => setNameBn(event.target.value)} maxLength={150} placeholder={t('Bengali name (optional)')} className={fieldClass} />
      <input value={price} onChange={(event) => setPrice(event.target.value.replace(/[^\d.]/g, ''))} inputMode="decimal" placeholder={t('Price')} className={fieldClass} />
      <input value={originalPrice} onChange={(event) => setOriginalPrice(event.target.value.replace(/[^\d.]/g, ''))} inputMode="decimal" placeholder={t('Old price (optional)')} className={fieldClass} />
      <div className="mt-[4px] flex gap-[6px]">
        <button type="submit" disabled={!isValid || save.isPending} className="flex-1 cursor-pointer rounded-[6px] bg-primary py-[6px] text-[13px] font-semibold text-white disabled:cursor-not-allowed disabled:bg-primary-disabled">
          {save.isPending ? t('Saving...') : t('Save')}
        </button>
        <button type="button" onClick={onDone} className="flex-1 cursor-pointer rounded-[6px] border border-chip bg-white py-[6px] text-[13px] font-semibold text-ink">
          {t('Cancel')}
        </button>
      </div>
    </form>
  );
}
