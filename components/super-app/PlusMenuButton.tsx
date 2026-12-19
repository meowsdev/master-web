'use client';

import { CSSProperties, useEffect, useRef, useState } from 'react';
import { useT } from '@/lib/i18n';
import { HugeiconsIcon, IconSvgElement } from '@hugeicons/react';
import { PlusSignIcon } from '@hugeicons/core-free-icons';

export interface PlusMenuItem {
  label: string;
  icon: IconSvgElement;
  onClick: () => void;
}

/*
 * The green + that offers a choice, e.g. "New order" or "Quotation". With one item it acts at once, exactly like a
 * plain +. `opens` says where the menu goes: next to a button on the left rail ("right") or under a header
 * button on the right ("down").
 */
export function PlusMenuButton({
  items,
  label,
  opens = 'down',
  className = '',
  tone = 'primary',
  size = 'regular',
}: {
  items: PlusMenuItem[];
  label: string;
  opens?: 'down' | 'right';
  className?: string;
  /** warm: the client's new-order + (pink → red, 44px, no white border), for the + that creates an order. */
  tone?: 'primary' | 'warm';
  /** rail: smaller (34px), to sit evenly with the rail's other icons (the partner's + while a due is open). */
  size?: 'regular' | 'rail';
}) {
  const t = useT();
  const isRail = size === 'rail';
  const [isOpen, setIsOpen] = useState(false);
  // Placed on the screen from the button's position, so a rail or header that clips its overflow cannot cut it off.
  const [menuStyle, setMenuStyle] = useState<CSSProperties>({});
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    const closeOnOutsideClick = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setIsOpen(false);
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsOpen(false);
    };
    document.addEventListener('mousedown', closeOnOutsideClick);
    document.addEventListener('keydown', closeOnEscape);
    return () => {
      document.removeEventListener('mousedown', closeOnOutsideClick);
      document.removeEventListener('keydown', closeOnEscape);
    };
  }, [isOpen]);

  const press = () => {
    if (items.length === 1) {
      items[0].onClick();
      return;
    }
    const rect = rootRef.current?.getBoundingClientRect();
    if (rect) {
      setMenuStyle(
        opens === 'right'
          ? { left: rect.right + 8, bottom: Math.max(8, window.innerHeight - rect.bottom) }
          : { top: rect.bottom + 8, right: Math.max(8, window.innerWidth - rect.right) },
      );
    }
    setIsOpen((open) => !open);
  };

  return (
    <div ref={rootRef} className={`relative shrink-0 ${className}`}>
      <button
        type="button"
        onClick={press}
        title={t(label)}
        aria-label={t(label)}
        aria-haspopup={items.length > 1 ? 'menu' : undefined}
        aria-expanded={items.length > 1 ? isOpen : undefined}
        className={
          tone === 'warm'
            ? `btn-warm flex ${isRail ? 'size-[34px]' : 'size-[44px]'} cursor-pointer items-center justify-center rounded-full text-white transition-transform hover:scale-105`
            : 'btn-raised flex size-[40px] cursor-pointer items-center justify-center rounded-full bg-primary text-white transition-transform hover:scale-105'
        }
      >
        <HugeiconsIcon icon={PlusSignIcon} size={isRail ? 18 : tone === 'warm' ? 22 : 20} strokeWidth={2.5} />
      </button>
      {isOpen && (
        <div
          role="menu"
          style={menuStyle}
          className="fixed z-[60] w-[200px] rounded-[12px] border border-line bg-white p-[6px] shadow-lg"
        >
          {items.map((item) => (
            <button
              key={item.label}
              type="button"
              role="menuitem"
              onClick={() => {
                setIsOpen(false);
                item.onClick();
              }}
              className="flex w-full cursor-pointer items-center gap-[10px] rounded-[8px] px-[10px] py-[10px] text-left text-[14px] font-semibold text-ink hover:bg-surface"
            >
              <HugeiconsIcon icon={item.icon} size={18} strokeWidth={1.8} className="text-primary" />
              {t(item.label)}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
