'use client';

import { ReactNode, useEffect, useRef, useState } from 'react';
import { HugeiconsIcon, IconSvgElement } from '@hugeicons/react';
import { Attachment01Icon, CallIcon, Mic01Icon, PlusSignIcon, SentIcon } from '@hugeicons/core-free-icons';
import { ComingSoonDialog } from '../provider/ComingSoonDialog';

interface OrderChatComposerProps {
  draft: string;
  onDraftChange: (text: string) => void;
  onSubmit: () => void;
  canSend: boolean;
  /** A closed order's chat stays readable but cannot take new messages. */
  isDisabled?: boolean;
  /** Shown in the box while it is disabled, e.g. why the chat has not started yet. */
  disabledHint?: string;
  /** Role-specific buttons after the box, e.g. the provider's + menu of job actions. */
  actions?: ReactNode;
  /** `actions` already holds this role's own + menu (provider / technician), so the default + is left out. */
  hasOwnPlusMenu?: boolean;
  /**
   * Entries for the default + (e.g. the customer's and staff's Invoice). Given: the + opens this menu and stays usable
   * after the chat closes, so a completed order's invoice can still be printed. Left out: the + says "coming soon".
   */
  plusMenu?: ComposerPlusItem[];
}

export interface ComposerPlusItem {
  id: string;
  label: string;
  icon: IconSvgElement;
  isEnabled: boolean;
  onSelect: () => void;
}

const iconButton = 'flex size-[32px] shrink-0 cursor-pointer items-center justify-center rounded-full text-ink transition-colors hover:bg-surface disabled:cursor-not-allowed disabled:opacity-40';

/*
 * The one message box of every chat, for every role (customer, provider, technician, staff, support): attach, type,
 * voice message, and on the right call (empty box) or send (something typed). Roles add their own buttons through
 * `actions`. Every chat ends with a green +: a role's own + menu, or else this one. Attach, voice, call and this + are
 * not built yet and say so.
 */
export function OrderChatComposer({ draft, onDraftChange, onSubmit, canSend, isDisabled = false, disabledHint, actions, hasOwnPlusMenu = false, plusMenu }: OrderChatComposerProps) {
  const [isComingSoonOpen, setIsComingSoonOpen] = useState(false);
  const [isPlusMenuOpen, setIsPlusMenuOpen] = useState(false);
  const plusMenuRef = useRef<HTMLDivElement>(null);
  const hasPlusMenu = Boolean(plusMenu && plusMenu.length > 0);
  useEffect(() => {
    if (!isPlusMenuOpen) return;
    const closeOnOutsideClick = (event: MouseEvent) => {
      if (!plusMenuRef.current?.contains(event.target as Node)) setIsPlusMenuOpen(false);
    };
    document.addEventListener('mousedown', closeOnOutsideClick);
    return () => document.removeEventListener('mousedown', closeOnOutsideClick);
  }, [isPlusMenuOpen]);
  const comingSoon = () => setIsComingSoonOpen(true);
  const hasText = draft.trim().length > 0;

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit();
      }}
      className="flex shrink-0 items-center gap-[10px] bg-surface px-[16px] pb-[16px] pt-[8px]"
    >
      <div className="flex h-[48px] min-w-0 flex-1 items-center gap-[6px] rounded-[24px] bg-white px-[8px] shadow-sm">
        <button type="button" onClick={comingSoon} disabled={isDisabled} aria-label="Attach" title="Attach" className={iconButton}>
          <HugeiconsIcon icon={Attachment01Icon} size={20} />
        </button>

        <input
          value={draft}
          onChange={(event) => onDraftChange(event.target.value)}
          maxLength={1000}
          disabled={isDisabled}
          placeholder={isDisabled && disabledHint ? disabledHint : 'Type a message'}
          className="min-w-0 flex-1 bg-transparent px-[4px] text-[14px] font-medium text-ink outline-none placeholder:text-muted"
        />

        <button type="button" onClick={comingSoon} disabled={isDisabled} aria-label="Voice message" title="Voice message" className={iconButton}>
          <HugeiconsIcon icon={Mic01Icon} size={20} />
        </button>

        {/* Something typed: send it. Nothing typed: call. */}
        {hasText ? (
          <button type="submit" disabled={!canSend || isDisabled} aria-label="Send message" title="Send" className="flex size-[36px] shrink-0 cursor-pointer items-center justify-center rounded-full bg-primary text-white transition-colors hover:bg-primary/90 disabled:bg-primary-disabled">
            <HugeiconsIcon icon={SentIcon} size={18} />
          </button>
        ) : (
          <button type="button" onClick={comingSoon} disabled={isDisabled} aria-label="Call" title="Call" className="flex size-[36px] shrink-0 cursor-pointer items-center justify-center rounded-full bg-primary text-white transition-colors hover:bg-primary/90 disabled:bg-primary-disabled">
            <HugeiconsIcon icon={CallIcon} size={18} />
          </button>
        )}
      </div>

      {actions}

      {!hasOwnPlusMenu && !hasPlusMenu && (
        <button
          type="button"
          onClick={comingSoon}
          disabled={isDisabled}
          aria-label="More"
          title="More"
          className="btn-raised flex size-[40px] shrink-0 cursor-pointer items-center justify-center rounded-full bg-primary text-white transition-transform hover:scale-105 disabled:cursor-not-allowed disabled:bg-primary-disabled disabled:hover:scale-100"
        >
          <HugeiconsIcon icon={PlusSignIcon} size={20} strokeWidth={2} />
        </button>
      )}

      {!hasOwnPlusMenu && hasPlusMenu && (
        <div ref={plusMenuRef} className="relative shrink-0">
          <button
            type="button"
            onClick={() => setIsPlusMenuOpen((isOpen) => !isOpen)}
            aria-label="More"
            aria-expanded={isPlusMenuOpen}
            title="More"
            className="btn-raised flex size-[40px] shrink-0 cursor-pointer items-center justify-center rounded-full bg-primary text-white transition-transform hover:scale-105"
          >
            <HugeiconsIcon icon={PlusSignIcon} size={20} strokeWidth={2} />
          </button>
          {isPlusMenuOpen && (
            <div role="menu" className="absolute bottom-[48px] right-0 z-30 w-[220px] rounded-[12px] border border-line bg-white p-[6px] shadow-lg">
              {plusMenu?.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  role="menuitem"
                  disabled={!item.isEnabled}
                  onClick={() => {
                    setIsPlusMenuOpen(false);
                    item.onSelect();
                  }}
                  className="flex w-full cursor-pointer items-center gap-[10px] rounded-[8px] px-[10px] py-[10px] text-left text-[14px] font-semibold text-ink hover:bg-surface disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent"
                >
                  <HugeiconsIcon icon={item.icon} size={18} />
                  {item.label}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {isComingSoonOpen && <ComingSoonDialog onClose={() => setIsComingSoonOpen(false)} />}
    </form>
  );
}
