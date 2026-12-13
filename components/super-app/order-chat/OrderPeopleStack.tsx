'use client';

import { KeyboardEvent, MouseEvent } from 'react';
import { Order, OrderPerson, OrderPersonRole } from '@/types/order.types';
import { useOrderPanelStore } from '@/store/useOrderPanelStore';
import { useAuthStore } from '@/store/useAuthStore';
import { SupportAvatar } from '../support/SupportAvatar';

const ROLE_LABEL: Record<OrderPersonRole, string> = {
<<<<<<< Updated upstream
  CLIENT: 'ক্লায়েন্ট',
  PARTNER: 'পার্টনার',
  SPECIALIST: 'স্পেশালিস্ট',
  COUNSELOR: 'কাউন্সেলর',
  ADMIN: 'অফিস',
=======
  CLIENT: 'Client',
  PARTNER: 'Partner',
  SPECIALIST: 'Specialist',
  COUNSELOR: 'Counselor',
  ADMIN: 'Office',
>>>>>>> Stashed changes
};

/**
 * Who each role sees on the avatar row, first one by name and photo, the rest as small photos (owner, 2026-12-10):
 * the counselor sees the partner (the specialist, office and client as photos), the partner sees the specialist,
 * the specialist sees the client, the client sees the specialist (the partner when no specialist is assigned)
<<<<<<< Updated upstream
 * and the other one's photo beside it, and an admin sees the counselor. A counselor looking at another counselor's order (the "সব অর্ডার" list) sees that counselor
=======
 * and the other one's photo beside it, and an admin sees the counselor. A counselor looking at another counselor's order (the "All orders" list) sees that counselor
>>>>>>> Stashed changes
 * first, so a client or partner arriving in Support can be handed over to the right person.
 */
function stackOrder(viewerRole: string, isOtherCounselorsOrder: boolean, hasSpecialist: boolean): OrderPersonRole[] {
  // The client sees both photos, partner and specialist; the name is whoever is doing the work (owner, 2026-12-10).
  if (viewerRole === 'CLIENT') return hasSpecialist ? ['SPECIALIST', 'PARTNER'] : ['PARTNER'];
  if (viewerRole === 'PARTNER') return hasSpecialist ? ['SPECIALIST', 'COUNSELOR', 'CLIENT'] : ['CLIENT', 'COUNSELOR'];
  if (viewerRole === 'SPECIALIST') return ['CLIENT', 'PARTNER', 'COUNSELOR'];
  if (viewerRole === 'COUNSELOR' && !isOtherCounselorsOrder) return ['PARTNER', 'SPECIALIST', 'ADMIN', 'CLIENT'];
  // Admins, other office staff, and a counselor on someone else's order: the counselor first.
  return ['COUNSELOR', 'PARTNER', 'SPECIALIST', 'CLIENT'];
}

/** The people to show, in the order this viewer sees them; the first one is the named one. */
export function orderPeopleFor(order: Order, viewerRole: string, viewerId: string): OrderPerson[] {
  const people = order.people ?? [];
  if (people.length === 0) return [];
  const isOtherCounselorsOrder = Boolean(order.counselorId && order.counselorId !== viewerId);
  const hasSpecialist = people.some((person) => person.role === 'SPECIALIST');
  return stackOrder(viewerRole, isOtherCounselorsOrder, hasSpecialist)
    .map((role) => people.find((person) => person.role === role && person.userId !== viewerId))
    .filter((person): person is OrderPerson => Boolean(person));
}

interface PersonButtonProps {
  person: OrderPerson;
  sizeClass: string;
  className?: string;
  /** Inside the order card, which is itself a button: a span, so the markup stays valid. */
  asSpan: boolean;
  onOpen: (userId: string) => void;
  children?: React.ReactNode;
}

function PersonButton({ person, sizeClass, className = '', asSpan, onOpen, children }: PersonButtonProps) {
  const title = `${ROLE_LABEL[person.role]}: ${person.name ?? ''}`.trim();
  const open = (event: MouseEvent | KeyboardEvent) => {
    event.stopPropagation();
    event.preventDefault();
    onOpen(person.userId);
  };
  const body = (
    <>
      <SupportAvatar name={person.name ?? ''} photo={person.photoUrl} sizeClass={sizeClass} />
      {children}
    </>
  );
  const shared = `flex min-w-0 cursor-pointer items-center gap-[6px] ${className}`;
  if (asSpan) {
    return (
      <span role="button" tabIndex={0} title={title} aria-label={title} onClick={open} onKeyDown={(event) => (event.key === 'Enter' || event.key === ' ') && open(event)} className={shared}>
        {body}
      </span>
    );
  }
  return (
    <button type="button" title={title} aria-label={title} onClick={open} className={shared}>
      {body}
    </button>
  );
}

interface OrderPeopleStackProps {
  order: Order;
  /** header: the chat header (28px + the name); row: the order card in the list (18px). */
  variant?: 'header' | 'row';
}

/*
 * The order's people as a row of round photos, in the chat header and on the order card: the one this role works with
 * by name and photo, everyone else as small photos. Tapping any photo opens that person's profile in the right panel.
 */
export function OrderPeopleStack({ order, variant = 'header' }: OrderPeopleStackProps) {
  const openPanel = useOrderPanelStore((state) => state.open);
  // The role being used right now (Switch Account changes it), so a specialist who switched sees the client's row.
  const viewerId = useAuthStore((state) => state.user?.id);
  const viewerRole = useAuthStore((state) => state.activeRole ?? state.user?.role);
  const people = orderPeopleFor(order, viewerRole ?? '', viewerId ?? '');
  if (people.length === 0) return null;

  const [lead, ...others] = people;
  const isRow = variant === 'row';
  const asSpan = isRow;
  const openProfile = (userId: string) => openPanel(userId, 'userProfile');

  return (
    <span className="flex min-w-0 shrink items-center gap-[8px]">
      <PersonButton person={lead} asSpan={asSpan} onOpen={openProfile} sizeClass={isRow ? 'size-[18px] text-[10px]!' : 'size-[28px] text-[13px]!'}>
        {/* Phones: the photo only (the title needs the room); the name is in its tooltip. */}
        <span className={`truncate text-ink ${isRow ? 'text-[13px] font-medium' : 'hidden max-w-[140px] text-[14px] font-semibold sm:inline'}`}>{lead.name ?? ROLE_LABEL[lead.role]}</span>
      </PersonButton>
      {others.length > 0 && (
        <span className="flex shrink-0 items-center">
          {others.map((person, index) => (
            <PersonButton
              key={person.userId}
              person={person}
              asSpan={asSpan}
              onOpen={openProfile}
              className={index > 0 ? (isRow ? '-ml-[5px]' : '-ml-[7px]') : ''}
              sizeClass={`${isRow ? 'size-[16px] text-[9px]!' : 'size-[24px] text-[11px]!'} ring-1 ring-white`}
            />
          ))}
        </span>
      )}
    </span>
  );
}
