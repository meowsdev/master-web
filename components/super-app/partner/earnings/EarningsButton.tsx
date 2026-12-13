'use client';

import { HugeiconsIcon } from '@hugeicons/react';
import { Wallet01Icon } from '@hugeicons/core-free-icons';
import { SidePanelShell } from '@/components/modals/SidePanelShell';
import { ChipRow } from '../../ChipRow';
import { railIconClass } from '../../RailIconButton';
import { EarningsTab } from './EarningsTab';
import { LevelTab } from './LevelTab';
import { useEarningsPanelStore } from '@/store/useEarningsPanelStore';
const TABS = [
  { id: 'EARNINGS', label: 'Earnings' },
  { id: 'LEVEL', label: 'Level' },
] as const;

/*
<<<<<<< Updated upstream
 * The partner's "আয় ও লেভেল" button: on the left rail on wide screens, in the profile header on phones.
=======
 * The partner's "Earnings and level" button: on the left rail on wide screens, in the profile header on phones.
>>>>>>> Stashed changes
 * Opens the right panel with two tabs: earnings and level. Pay Now (profile header) opens the same panel through the
 * shared store (useEarningsPanelStore).
 */
export function EarningsButton({ userId, variant }: { userId: string; /** rail: the left bar on wide screens; header: the profile header on phones, where the rail is hidden. */ variant: 'rail' | 'header' }) {
  const { isOpen, tab, open, setTab, close } = useEarningsPanelStore();

  return (
    <>
      <button
        type="button"
        onClick={() => open()}
        title="Earnings and level"
        aria-label="Earnings and level"
        className={
          variant === 'rail'
            ? railIconClass(isOpen)
            : 'relative flex size-[40px] shrink-0 cursor-pointer items-center justify-center rounded-full text-ink hover:bg-surface md:hidden'
        }
      >
        <HugeiconsIcon icon={Wallet01Icon} size={22} strokeWidth={variant === 'rail' && isOpen ? 2 : 1.7} />
      </button>

      {isOpen && (
        <SidePanelShell title="Earnings and level" onClose={close}>
          <div className="mb-[8px]">
            <ChipRow chips={TABS} activeId={tab} onSelect={setTab} label="Earnings and level" rowClassName="pb-[12px]" />
          </div>
          {tab === 'EARNINGS' ? <EarningsTab userId={userId} /> : <LevelTab userId={userId} />}
        </SidePanelShell>
      )}
    </>
  );
}
