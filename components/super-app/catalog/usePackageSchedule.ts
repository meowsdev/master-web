'use client';

import { toast } from 'sonner';
import { useTapToSchedule } from '@/components/modals/catalog/ScheduleDialogHost';
import { useCartStore } from '@/store/useCartStore';
import { useCatalogPanelStore } from '@/store/useCatalogPanelStore';
import { useT } from '@/lib/i18n';
import type { CatalogVariant } from '@/types/catalog.types';
import type { PackageCardData } from './PackageCard';

/**
 * Tap to Schedule on a package card: the option picked on the card goes in the cart, then the calendar opens.
 * A package already in the cart just opens the calendar; one with no real option yet (an older package) opens
 * its panel on the right instead.
 *
 * One copy, so every place that draws package cards adds to the cart the same way.
 */
export function usePackageSchedule(mainServiceId: string) {
  const t = useT();
  const tapToSchedule = useTapToSchedule();
  const addToCart = useCartStore((state) => state.add);
  const cartLines = useCartStore((state) => state.carts[mainServiceId]);
  const openSubService = useCatalogPanelStore((state) => state.openSubService);

  return (card: PackageCardData, picked: CatalogVariant | null) => {
    const alreadyInCart = cartLines?.some((line) => line.subServiceId === card.id && (!picked || line.variantId === picked.id));
    if (alreadyInCart) {
      tapToSchedule(mainServiceId);
      return;
    }
    if (!picked?.id) {
      openSubService(mainServiceId, card.id);
      toast.info(t('Choose an option and Add it first, then Tap to Schedule'));
      return;
    }
    addToCart(mainServiceId, {
      variantId: picked.id,
      subServiceId: card.id,
      subServiceName: card.name,
      subServiceNameBn: card.nameBn ?? null,
      variantName: picked.name,
      variantNameBn: picked.nameBn ?? null,
      unitPrice: Number(picked.price),
      priceUnit: picked.priceUnit,
      quantity: 1,
      imageUrl: picked.imageUrl ?? card.imageUrl ?? null,
    });
    tapToSchedule(mainServiceId);
  };
}
