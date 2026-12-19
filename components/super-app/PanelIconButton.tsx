'use client';

import { ReactNode } from 'react';
import { useT } from '@/lib/i18n';
import { HugeiconsIcon, IconSvgElement } from '@hugeicons/react';
import { railIconClass } from './RailIconButton';

/*
 * The round icon button in the top-right corner of a profile panel: Edit, the sound bell, and anything that joins
 * them later. One look for every role (owner, 2026-12-18), the same as a rail icon: 40px, no fill, a quiet grey
 * icon that darkens on hover; pressed-in state = the airy brand tint in a circle with a white ring (`isActive`).
 * The caller says only which icon and what it is called, so no screen draws this button by hand again.
 */
interface PanelIconButtonProps {
  icon: IconSvgElement;
  /** Its title and aria-label: what the button does, e.g. "Edit profile". */
  label: string;
  onClick: () => void;
  /** Pressed-in look, e.g. a switch that is on. */
  isActive?: boolean;
  disabled?: boolean;
  /** Pass 'switch' with `isActive` for an on/off button, so it reads as a switch. */
  role?: 'switch';
  /** A dot or count drawn on the corner. */
  badge?: ReactNode;
}

export function PanelIconButton({ icon, label, onClick, isActive = false, disabled = false, role, badge }: PanelIconButtonProps) {
  const t = useT();

  return (
    <button
      type="button"
      role={role}
      aria-checked={role === 'switch' ? isActive : undefined}
      onClick={onClick}
      disabled={disabled}
      title={t(label)}
      aria-label={t(label)}
      className={railIconClass(isActive)}
    >
      <HugeiconsIcon icon={icon} size={22} strokeWidth={isActive ? 2 : 1.7} />
      {badge}
    </button>
  );
}

/** The stack these buttons sit in, top-right of a profile panel: one under the other, 10px apart. */
export const PANEL_ICON_COLUMN_CLASS = 'flex flex-col items-end gap-[10px]';
