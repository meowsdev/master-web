'use client';

import { toast } from 'sonner';
import { HugeiconsIcon } from '@hugeicons/react';
import { Store01Icon } from '@hugeicons/core-free-icons';
import { railIconClass } from './RailIconButton';
import { useT } from '@/lib/i18n';

/*
 * Marketplace: the shop that is not open yet (owner, 2026-12-19).
 *
 * Every role sees it, in the same place, faded, so the rail people learn today is the rail they keep the day it
 * opens. It is deliberately **not** a `disabled` button: a disabled one swallows the tap and leaves the person
 * wondering whether the app is broken. This one answers.
 */
export function MarketplaceRailButton() {
  const t = useT();
  return (
    <button
      type="button"
      onClick={() => toast.info(t('Marketplace is coming soon'))}
      // Faded and announced as unavailable, but still reachable by keyboard: the answer is the point.
      aria-disabled="true"
      title={t('Marketplace · Coming soon')}
      aria-label={t('Marketplace, coming soon')}
      className={`${railIconClass(false)} opacity-40 hover:text-muted`}
    >
      <HugeiconsIcon icon={Store01Icon} size={22} strokeWidth={1.7} />
    </button>
  );
}
