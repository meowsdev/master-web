'use client';

import { ReactNode } from 'react';
import { avatarTone } from '@/lib/avatar-tone';
import { HugeiconsIcon, IconSvgElement } from '@hugeicons/react';
import { Alert02Icon, Calendar03Icon, Store01Icon, UserIcon, Wrench01Icon } from '@hugeicons/core-free-icons';
import { Order, OrderStatus } from '@/types/order.types';
import { useOrderPanelStore } from '@/store/useOrderPanelStore';
import { buildOrderTabLabel, formatScheduleLine, formatMessageTime } from './order-labels';

const STATUS_TEXT: Partial<Record<OrderStatus, string>> = {
  [OrderStatus.ACCEPTED]: 'Active',
  [OrderStatus.IN_PROGRESS]: 'Active',
  [OrderStatus.COMPLETED]: 'Complete',
  [OrderStatus.CANCELLED]: 'Cancel',
};

function Line({ icon, children }: { icon: IconSvgElement; children: ReactNode }) {
  return (
    <li className="flex items-start gap-[10px] text-[14px] font-semibold text-ink">
      <HugeiconsIcon icon={icon} size={18} className="mt-[2px] shrink-0" />
      {/* A long name with no spaces wraps inside the card instead of running under the photo. */}
      <span className="min-w-0 [overflow-wrap:anywhere]">{children}</span>
    </li>
  );
}

/** A name that opens the person's profile on the right, like a sender's name in the chat (WhatsApp's contact info). */
function ProfileLink({ userId, children }: { userId?: string | null; children: ReactNode }) {
  if (!userId) return <>{children}</>;
  return (
    <button
      type="button"
      onClick={() => useOrderPanelStore.getState().open(userId, 'userProfile')}
      title="View profile"
      className="cursor-pointer text-left font-semibold text-ink hover:underline"
    >
      {children}
    </button>
  );
}

/*
 * Incoming message that appears once a partner has the order (accepted, or assigned by an admin) and stays, also
 * after a cancel: the partner, the specialist when one is assigned, the shop, the workshop and the visit time. Each
 * name opens that person's profile on the right. Everything
 * shown comes from the backend's client-safe `assignmentCard`.
 */
export function AssignmentCard({ order }: { order: Order }) {
  const card = order.assignmentCard;
  if (!card) return null;
  const detail = order.bookingDetail;
<<<<<<< Updated upstream
  const roleLabel = card.role === 'SPECIALIST' ? 'স্পেশালিস্ট' : 'পার্টনার';
=======
  const roleLabel = card.role === 'SPECIALIST' ? 'Specialist' : 'Partner';
>>>>>>> Stashed changes

  return (
    <article className="w-full max-w-[420px] rounded-[20px] bg-white p-[16px]">
      <div className="flex items-start justify-between gap-[12px]">
        <div className="min-w-0 flex-1">
          <p className="truncate text-[13px] font-semibold text-ink">{buildOrderTabLabel(order)}</p>
          <ul className="mt-[12px] flex flex-col gap-[10px]">
            {card.partner ? (
              <>
                {card.partner.name && (
                  <Line icon={UserIcon}>
<<<<<<< Updated upstream
                    পার্টনার: <ProfileLink userId={card.partner.userId}>{card.partner.name}</ProfileLink>
=======
                    Partner: <ProfileLink userId={card.partner.userId}>{card.partner.name}</ProfileLink>
>>>>>>> Stashed changes
                  </Line>
                )}
                {card.specialist?.name && (
                  <Line icon={Wrench01Icon}>
<<<<<<< Updated upstream
                    স্পেশালিস্ট: <ProfileLink userId={card.specialist.userId}>{card.specialist.name}</ProfileLink>
=======
                    Specialist: <ProfileLink userId={card.specialist.userId}>{card.specialist.name}</ProfileLink>
>>>>>>> Stashed changes
                  </Line>
                )}
              </>
            ) : (
              card.name && <Line icon={UserIcon}>{roleLabel}: {card.name}</Line>
            )}
<<<<<<< Updated upstream
            {card.workshopAddress && <Line icon={Alert02Icon}>ওয়ার্কশপ: {card.workshopAddress}</Line>}
            {/* The shop is the partner's: its profile shows the shop's services, areas and reviews. */}
            {card.shopName && (
              <Line icon={Store01Icon}>
                দোকানের নাম: <ProfileLink userId={card.partner?.userId}>{card.shopName}</ProfileLink>
=======
            {card.workshopAddress && <Line icon={Alert02Icon}>Workshop: {card.workshopAddress}</Line>}
            {/* The shop is the partner's: its profile shows the shop's services, areas and reviews. */}
            {card.shopName && (
              <Line icon={Store01Icon}>
                Shop name: <ProfileLink userId={card.partner?.userId}>{card.shopName}</ProfileLink>
>>>>>>> Stashed changes
              </Line>
            )}
            {detail && (
              <Line icon={Calendar03Icon}>
                {formatScheduleLine(detail)}
              </Line>
            )}
          </ul>
        </div>

        {/* Rounded square, as in the Figma card; the initial stands in when there is no photo. */}
        {card.photoUrl ? (
          // eslint-disable-next-line @next/next/no-img-element -- photo URLs come from arbitrary hosts
          <img src={card.photoUrl} alt={card.name ?? ''} className="size-[58px] shrink-0 rounded-[16px] object-cover" />
        ) : (
          <span className={`flex size-[58px] shrink-0 items-center justify-center rounded-[16px] text-[22px] font-semibold ${avatarTone(card.name)}`}>
            {(card.name ?? '?').charAt(0)}
          </span>
        )}
      </div>

      <footer className="mt-[14px] flex items-end justify-between">
        <time className="text-[12px] font-medium text-muted">{formatMessageTime(order.acceptedAt ?? order.updatedAt)}</time>
        <span className="rounded-[10px] bg-white px-[14px] py-[8px] text-[14px] font-semibold text-muted shadow-[0_2px_8px_rgba(0,0,0,0.12)]">
          {STATUS_TEXT[order.orderStatus] ?? order.orderStatus}
        </span>
      </footer>
    </article>
  );
}
