'use client';

import { SwitchOption } from './useSwitchAccount';
import { useT } from '@/lib/i18n';

/** What `useSwitchAccount` returns; the button drives it and draws its menu. */
export interface SwitchAccountState {
  isBusy: boolean;
  options: SwitchOption[] | null;
  start: () => void;
  choose: (option: SwitchOption) => void;
  close: () => void;
}

/*
 * The Switch Account button, and the small menu it drops under itself when there is a choice to make (owner,
 * 2026-12-29): a specialist, who has three places to be. Client and partner alone switch on the press, so for
 * them nothing is drawn here at all.
 *
 * The button and its menu are one component because the menu hangs off the button: every place that offers
 * Switch Account -- the chat header, the staff header, the profile panel on a phone -- uses this, so the choice
 * looks and behaves the same wherever it is pressed, and the markup is written once.
 */
export function SwitchAccountButton({ state, className, isFullWidth = false }: {
  state: SwitchAccountState;
  /** The button's own look, which differs between a header bar and the profile panel. */
  className: string;
  /** The profile panel's button fills its width, so its menu does too. */
  isFullWidth?: boolean;
}) {
  const t = useT();
  const { isBusy, options, start, choose, close } = state;
  const isOpen = options !== null && options.length > 0;

  return (
    <div className={`relative ${isFullWidth ? 'w-full' : ''}`}>
      <button type="button" aria-haspopup="menu" aria-expanded={isOpen} disabled={isBusy} onClick={() => (isOpen ? close() : start())} className={className}>
        {t('Switch Account')}
      </button>
      {isOpen && (
        <>
          {/* A press anywhere else closes it, the way a dropdown should. */}
          <div className="fixed inset-0 z-40" onClick={close} />
          <ul role="menu" className={`absolute right-0 top-[calc(100%+6px)] z-50 overflow-hidden rounded-[12px] border border-line bg-white py-[4px] shadow-lg ${isFullWidth ? 'w-full' : 'min-w-[200px]'}`}>
            {options.map((option) => (
              <li key={option.target}>
                <button
                  type="button"
                  role="menuitem"
                  disabled={isBusy}
                  onClick={() => choose(option)}
                  className="w-full cursor-pointer px-[14px] py-[10px] text-left text-[14px] font-semibold text-ink hover:bg-surface disabled:opacity-50"
                >
                  {t(option.label)}
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
