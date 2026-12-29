'use client';

import { HEADER_BAR_HEIGHT_CLASS } from '@/components/modals/side-panel';
import { HeaderMenuItem } from './HeaderOptionsMenu';
import { useT } from '@/lib/i18n';

interface ChatEmptyHeaderProps {
  /** Clients, partners and specialists; without it the button is not shown (staff). */
  onSwitchAccount?: () => void;
  menuItems: HeaderMenuItem[];
}

/*
 * Header while no service is open (Figma): an empty bar with Switch Account and ⋮ on the right. One press
 * switches: where it goes is decided by the server, not by a menu here (owner, 2026-12-29; useSwitchAccount).
 */
export function ChatEmptyHeader({ onSwitchAccount }: ChatEmptyHeaderProps) {
  const t = useT();
  return (
    <header className={`flex ${HEADER_BAR_HEIGHT_CLASS} shrink-0 items-center justify-end gap-[12px] border-b border-line bg-white px-[16px]`}>
      {onSwitchAccount && (
        <button
          type="button"
          onClick={onSwitchAccount}
          className="h-[36px] cursor-pointer rounded-[10px] border border-chip bg-white px-[14px] text-[14px] font-semibold text-ink transition-colors hover:bg-surface"
        >
          {t('Switch Account')}
        </button>
      )}
      {/* <HeaderOptionsMenu items={menuItems} /> */}
    </header>
  );
}
