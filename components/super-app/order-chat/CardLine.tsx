import { HugeiconsIcon } from '@hugeicons/react';
import type { IconSvgElement } from '@hugeicons/react';
import type { ReactNode } from 'react';

/*
 * One line of an order-chat card: an icon and the text beside it, as a list item. Five cards carried their own
 * copy of this (advance, assignment, completion, payment attempt, payment summary).
 *
 * `align`: 'center' lines the icon up with a single line of text, which is what every card but one wants.
 * 'start' pins it to the first line and nudges it down 2px, for a card whose text sits beside a photo and can
 * run to several lines (AssignmentCard). A long name with no spaces wraps inside the card either way.
 */
export function CardLine({ icon, align = 'center', children }: { icon: IconSvgElement; align?: 'center' | 'start'; children: ReactNode }) {
  const isStart = align === 'start';
  return (
    <li className={`flex ${isStart ? 'items-start' : 'items-center'} gap-[10px] text-[14px] font-semibold text-ink`}>
      <HugeiconsIcon icon={icon} size={18} className={isStart ? 'mt-[2px] shrink-0' : 'shrink-0'} />
      <span className="min-w-0 [overflow-wrap:anywhere]">{children}</span>
    </li>
  );
}
