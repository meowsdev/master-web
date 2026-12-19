'use client';

import { ReactNode } from 'react';
import { useT } from '@/lib/i18n';
import { avatarTone } from '@/lib/avatar-tone';
import { Alert02Icon, Calendar03Icon, Store01Icon, UserIcon, Wrench01Icon } from '@hugeicons/core-free-icons';
import { Order, OrderStatus } from '@/types/order.types';
import { useOrderPanelStore } from '@/store/useOrderPanelStore';
import { buildOrderTabLabel, formatScheduleLine, formatMessageTime } from './order-labels';
import { CardLine } from './CardLine';

const STATUS_TEXT: Partial<Record<OrderStatus, string>> = {
  [OrderStatus.ACCEPTED]: 'Active',
  [OrderStatus.IN_PROGRESS]: 'Active',
  [OrderStatus.COMPLETED]: 'Complete',
  [OrderStatus.CANCELLED]: 'Cancel',
};


/** A name that opens the person's profile on the right, like a sender's name in the chat (WhatsApp's contact info). */
function ProfileLink({ userId, children }: { userId?: string | null; children: ReactNode }) {
  const t = useT();

  if (!userId) return <>{children}</>;
  return (
    <button
      type="button"
      onClick={() => useOrderPanelStore.getState().open(userId, 'userProfile')}
      title={t('View profile')}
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
  const t = useT();
  const card = order.assignmentCard;
  if (!card) return null;
  const detail = order.bookingDetail;
  const roleLabel = card.role === 'SPECIALIST' ? t('Specialist') : t('Partner');

  return (
    <article className="w-full max-w-[420px] rounded-[20px] bg-white p-[16px]">
      <div className="flex items-start justify-between gap-[12px]">
        <div className="min-w-0 flex-1">
          <p className="truncate text-[13px] font-semibold text-ink">{buildOrderTabLabel(order)}</p>
          <ul className="mt-[12px] flex flex-col gap-[10px]">
            {card.partner ? (
              <>
                {card.partner.name && (
                  <CardLine align="start" icon={UserIcon}>
                    {t('Partner')}: <ProfileLink userId={card.partner.userId}>{card.partner.name}</ProfileLink>
                  </CardLine>
                )}
                {card.specialist?.name && (
                  <CardLine align="start" icon={Wrench01Icon}>
                    {t('Specialist')}: <ProfileLink userId={card.specialist.userId}>{card.specialist.name}</ProfileLink>
                  </CardLine>
                )}
              </>
            ) : (
              card.name && <CardLine align="start" icon={UserIcon}>{roleLabel}: {card.name}</CardLine>
            )}
            {card.workshopAddress && <CardLine align="start" icon={Alert02Icon}>{t('Workshop')}: {card.workshopAddress}</CardLine>}
            {/* The shop is the partner's: its profile shows the shop's services, areas and reviews. */}
            {card.shopName && (
              <CardLine align="start" icon={Store01Icon}>
                {t('Shop name')}: <ProfileLink userId={card.partner?.userId}>{card.shopName}</ProfileLink>
              </CardLine>
            )}
            {detail && (
              <CardLine align="start" icon={Calendar03Icon}>
                {formatScheduleLine(detail)}
              </CardLine>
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
          {t(STATUS_TEXT[order.orderStatus] ?? order.orderStatus)}
        </span>
      </footer>
    </article>
  );
}
