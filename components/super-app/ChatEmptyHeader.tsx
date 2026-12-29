'use client';

import { HEADER_BAR_HEIGHT_CLASS } from '@/components/modals/side-panel';
import { HeaderMenuItem } from './HeaderOptionsMenu';
import { SwitchAccountButton, SwitchAccountState } from './switch-account/SwitchAccountButton';

interface ChatEmptyHeaderProps {
  /** Clients, partners and specialists; without it the button is not shown (staff). */
  switchAccount?: SwitchAccountState;
  menuItems: HeaderMenuItem[];
}

/** The bar above an empty chat area: Switch Account and \u22ee on the right. */
export function ChatEmptyHeader({ switchAccount }: ChatEmptyHeaderProps) {
  return (
    <header className={`flex ${HEADER_BAR_HEIGHT_CLASS} shrink-0 items-center justify-end gap-[12px] border-b border-line bg-white px-[16px]`}>
      {switchAccount && <SwitchAccountButton state={switchAccount} className={SWITCH_BUTTON_CLASS} />}
      {/* <HeaderOptionsMenu items={menuItems} /> */}
    </header>
  );
}

/** The Switch Account button as it looks in a header bar; the staff header uses the same. */
export const SWITCH_BUTTON_CLASS =
  'h-[36px] cursor-pointer rounded-[10px] border border-chip bg-white px-[14px] text-[14px] font-semibold text-ink transition-colors hover:bg-surface disabled:opacity-50';
