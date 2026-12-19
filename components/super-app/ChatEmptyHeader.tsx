'use client';

import { useState } from 'react';
import { HEADER_BAR_HEIGHT_CLASS } from '@/components/modals/side-panel';
import { HeaderMenuItem } from './HeaderOptionsMenu';
import { SwitchOption, switchOptionKey } from './switch-account/useSwitchAccount';
import { useT } from '@/lib/i18n';

interface ChatEmptyHeaderProps {
  /** Clients and partners only; without it the button is not shown (specialists, staff). */
  onSwitchAccount?: () => void;
  /** A specialist's sides: the button opens a dropdown of these instead (Switch to Partner / Client...). */
  switchOptions?: SwitchOption[] | null;
  onChooseSwitch?: (option: SwitchOption) => void;
  menuItems: HeaderMenuItem[];
}

/* Header while no service is open (Figma): an empty bar with Switch Account (a dropdown for specialists) and ⋮ on the right. */
export function ChatEmptyHeader({ onSwitchAccount, switchOptions, onChooseSwitch }: ChatEmptyHeaderProps) {
  const t = useT();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  return (
    <header className={`flex ${HEADER_BAR_HEIGHT_CLASS} shrink-0 items-center justify-end gap-[12px] border-b border-line bg-white px-[16px]`}>
      {switchOptions && switchOptions.length > 0 && onChooseSwitch ? (
        <div className="relative">
          <button
            type="button"
            aria-haspopup="menu"
            aria-expanded={isMenuOpen}
            onClick={() => setIsMenuOpen((open) => !open)}
            className="h-[36px] cursor-pointer rounded-[10px] border border-chip bg-white px-[14px] text-[14px] font-semibold text-ink transition-colors hover:bg-surface"
          >
            {t('Switch Account')}
          </button>
          {isMenuOpen && (
            <>
              <div className="fixed inset-0 z-40" onClick={() => setIsMenuOpen(false)} />
              <ul role="menu" className="absolute right-0 top-[42px] z-50 min-w-[200px] overflow-hidden rounded-[12px] border border-line bg-white py-[4px] shadow-lg">
                {switchOptions.map((option) => (
                  <li key={switchOptionKey(option)}>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setIsMenuOpen(false);
                        onChooseSwitch(option);
                      }}
                      className="w-full cursor-pointer px-[14px] py-[10px] text-left text-[14px] font-semibold text-ink hover:bg-surface"
                    >
                      {option.label}
                    </button>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      ) : onSwitchAccount && (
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
