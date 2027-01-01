'use client';

import { useT } from '@/lib/i18n';
import { useCatalogPanelStore } from '@/store/useCatalogPanelStore';

/**
 * The way to give this partner work. Two of them, and both end in an ordinary order with their name on it
 * (owner, 2027-01-01): **a package of theirs**, tapped in the list above, at the price the catalog already
 * shows; or **Custom order**, for work whose price is talked over in the chat of that order. The second is
 * the button here, because it is the one that fits anything.
 *
 * **There is no Message button** (owner, 2027-01-01): a partner cannot be written to directly at all for
 * now. Talking starts inside an order and stays there, where the price, the schedule and what was agreed
 * are all on one record. Nothing about direct threads is deleted -- the Inbox still lists the ones that
 * exist -- this page simply offers no way into one.
 */
export function PartnerPageActions({ partnerUserId }: { partnerUserId: string }) {
  const t = useT();

  return (
    <div className="mx-auto mt-[24px] w-full max-w-[400px]">
      <button
        type="button"
        onClick={() => useCatalogPanelStore.getState().openCustom(null, partnerUserId)}
        className="flex h-[44px] w-full cursor-pointer items-center justify-center rounded-[10px] bg-primary px-[20px] text-[14px] font-semibold text-white"
      >
        {t('Custom order — agree the price in chat')}
      </button>
    </div>
  );
}
