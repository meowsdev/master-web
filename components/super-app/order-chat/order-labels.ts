import { Order } from '@/types/order.types';
import { translate } from '@/lib/i18n';

/**
 * "#A94K2B | @manik05 | Master" - the order id, the partner's username, then their company
 * (or their own name without a company). Until a partner accepts, only "#A94K2B".
 */
export function buildOrderTabLabel(order: Order): string {
  const { partnerUsername, partnerName } = order.assignee ?? { partnerUsername: null, partnerName: null };
  return [`#${order.referenceCode}`, partnerUsername, partnerName].filter(Boolean).join(' | ');
}

/** The scheduled day in Bengali, e.g. "20 November 2026". */
export function formatScheduleDate(isoDate: string): string {
  return new Date(isoDate).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
}

/**
 * The booking's one line: "20 November 2026 | 2 - 4 pm" for a visit, and for a digital order, which has no visit
 * window (docs/digital-service.md), the delivery deadline instead.
 */
export function formatScheduleLine(detail: { scheduledDate: string; timeSlot?: string | null }): string {
  const day = formatScheduleDate(detail.scheduledDate);
  return detail.timeSlot ? `${day} | ${detail.timeSlot}` : `${translate('Delivery by')} ${day}`;
}

/** "11.14 AM": the time under every chat message and card, in the viewer's time zone. */
export const formatMessageTime = (isoDate: string) =>
  new Date(isoDate).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }).replace(':', '.');
