'use client';

import { HugeiconsIcon } from '@hugeicons/react';
import { useLocalizedName, useT } from '@/lib/i18n';
import { ArrowRight01Icon, ShoppingCart01Icon } from '@hugeicons/core-free-icons';
import { cartLineAmount, useCartStore } from '@/store/useCartStore';
import { useTapToSchedule } from '@/components/modals/catalog/ScheduleDialogHost';
import { formatTaka } from '@/components/modals/place-order/format-taka';

interface CartBarProps {
  mainServiceId: string;
  isAuthenticated: boolean;
  onRequireAuth: () => void;
}

/*
 * Sticky bar under the Services grid while this main service's cart holds something (only while the right-hand panel
 * is closed). Same pink → red look as the panel's Tap to Schedule (ScheduleCta): a soft warm tint, the warm cart
 * badge and a `btn-warm` button with the same shine and arrow.
 */
export function CartBar({ mainServiceId }: CartBarProps) {
  const t = useT();
  const l = useLocalizedName();
  const lines = useCartStore((state) => state.carts[mainServiceId]);
  // Same as Tap to Schedule: the calendar first, then the order confirmation.
  const tapToSchedule = useTapToSchedule();
  if (!lines || lines.length === 0) return null;

  const itemCount = lines.reduce((sum, line) => sum + (line.priceUnit === 'FIXED' ? 1 : line.quantity), 0);
  const total = lines.reduce((sum, line) => sum + cartLineAmount(line), 0);

  return (
    <div className="flex shrink-0 items-center justify-between gap-[12px] border-t border-brand-red/20 bg-brand-pink/10 px-[16px] py-[10px] md:px-[24px]">
      <div className="flex min-w-0 items-center gap-[10px]">
        <span className="relative flex size-[36px] items-center justify-center rounded-full bg-brand-pink/15 text-brand-red">
          <HugeiconsIcon icon={ShoppingCart01Icon} size={20} />
          <span className="absolute -right-[4px] -top-[4px] flex h-[18px] min-w-[18px] items-center justify-center rounded-full btn-warm px-[4px] text-[11px] font-bold text-white">
            {itemCount}
          </span>
        </span>
        <div className="min-w-0">
          <p className="truncate text-[13px] text-muted">{lines.map((line) => l(line.subServiceName, line.subServiceNameBn)).join(', ')}</p>
          <p key={total} className="schedule-cta-bump text-[16px] font-semibold text-brand-red">{formatTaka(total)}</p>
        </div>
      </div>
      <button
        type="button"
        onClick={() => tapToSchedule(mainServiceId)}
        className="group relative flex h-[40px] shrink-0 cursor-pointer items-center gap-[8px] overflow-hidden rounded-[10px] btn-warm pl-[18px] pr-[6px] text-[14px] font-semibold text-white shadow-[0_8px_20px_rgba(252,65,61,0.28)] transition-all duration-200 hover:-translate-y-[2px] hover:shadow-[0_12px_26px_rgba(252,65,61,0.38)] active:translate-y-0 active:scale-[0.99]"
      >
        <span aria-hidden className="schedule-cta-shine pointer-events-none absolute inset-y-0 left-0 w-[30%] bg-gradient-to-r from-transparent via-white/25 to-transparent" />
        <span className="relative">{t('Tap to Schedule')}</span>
        <span className="relative flex size-[28px] items-center justify-center rounded-full bg-white text-brand-red transition-transform duration-200 group-hover:translate-x-[3px]">
          <HugeiconsIcon icon={ArrowRight01Icon} size={16} strokeWidth={2.2} />
        </span>
      </button>
    </div>
  );
}
