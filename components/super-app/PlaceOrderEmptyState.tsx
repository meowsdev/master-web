'use client';

import { HugeiconsIcon } from '@hugeicons/react';
import { useT } from '@/lib/i18n';
import { PlusSignIcon } from '@hugeicons/core-free-icons';

interface PlaceOrderEmptyStateProps {
  onPlaceOrder: () => void;
}

/*
 * What a signed-in client sees before opening any chat: a blank canvas with one action. A white card fading to a
 * faint mint, a white border, the outlined gradient + (`plus-outline`) and a quiet label, with room to breathe.
 */
export function PlaceOrderEmptyState({ onPlaceOrder }: PlaceOrderEmptyStateProps) {
  const t = useT();

  return (
    <div className="flex min-w-0 flex-1 items-center justify-center bg-surface">
      <button
        type="button"
        onClick={onPlaceOrder}
        className="group flex h-[148px] w-[168px] cursor-pointer flex-col items-center justify-center gap-[16px] rounded-[16px] border-2 border-white bg-gradient-to-b from-white to-secondary/20 shadow-[0_2px_10px_rgba(32,41,57,0.05)] transition-all duration-200 hover:-translate-y-[2px] hover:shadow-[0_10px_24px_rgba(51,136,254,0.12)]"
      >
        <span className="plus-outline flex size-[56px] items-center justify-center rounded-full transition-transform duration-200 group-hover:scale-105">
          <HugeiconsIcon icon={PlusSignIcon} size={24} strokeWidth={2.5} />
        </span>
        <span className="text-[16px] font-medium tracking-[-0.2px] text-muted transition-colors group-hover:text-ink">{t('Place Order')}</span>
      </button>
    </div>
  );
}
