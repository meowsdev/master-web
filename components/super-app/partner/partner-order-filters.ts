import { Order } from '@/types/order.types';

export const hasOpenRevision = (order: Order) =>
  Boolean(order.revisions?.some((revision) => revision.revisionStatus === 'REQUESTED' || revision.revisionStatus === 'ACCEPTED'));

/** "#J2BLMN | Alif Khan" - the order id and the client's name. */
export const partnerOrderTitle = (order: Order) => `#${order.referenceCode} | ${order.client?.user?.name || order.client?.user?.username || 'Client'}`;
