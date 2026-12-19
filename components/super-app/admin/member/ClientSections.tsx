import { formatTaka } from '@/components/modals/place-order/format-taka';
import { OrderStatus } from '@/types/order.types';
import { MemberDetails } from '@/types/admin-member.types';
import { ORDER_STATUS_LABEL } from '../../order-history/order-status';
import { Fact, OrderCounts, ReviewList, Section, formatDate } from './MemberParts';
import { useT } from '@/lib/i18n';

/**
 * The server counts per service, and several services share a name (every category has its own hidden "Custom
 * request"): one chip per name, with the counts added up.
 */
function servicesByName(services: Array<{ name: string; count: number }>) {
  const counts = new Map<string, number>();
  for (const service of services) counts.set(service.name, (counts.get(service.name) ?? 0) + service.count);
  return [...counts].map(([name, count]) => ({ name, count }));
}

/* A client: how much they order, what for, and each recent order. */
export function ClientSections({ client }: { client: NonNullable<MemberDetails['client']> }) {
  const t = useT();
  return (
    <>
      <Section title={t('Orders')}>
        <Fact label={t('Total orders')}>{client.orderCount}</Fact>
        <Fact label={t('Spent on completed orders')}>{formatTaka(client.totalSpent)}</Fact>
        <Fact label={t('Rating')}>{client.rating > 0 ? `★ ${client.rating.toFixed(1)}` : 'New'}</Fact>
        <div className="mt-[6px]">
          <OrderCounts byStatus={client.ordersByStatus} />
        </div>
      </Section>

      <Section title={`Ratings from partners · ${client.ratings.length}`}>
        <ReviewList reviews={client.ratings} />
      </Section>

      <Section title={t('Services they use')}>
        {client.services.length === 0 && <p className="text-[14px] font-medium text-muted">{t('Nothing ordered yet.')}</p>}
        <p className="flex flex-wrap gap-[6px]">
          {servicesByName(client.services).map((service) => (
            <span key={service.name} className="rounded-full bg-surface px-[10px] py-[3px] text-[12px] font-semibold text-ink">
              {service.name} × {service.count}
            </span>
          ))}
        </p>
      </Section>

      <Section title={t('Recent orders')}>
        <ul className="flex flex-col gap-[8px]">
          {client.recentOrders.map((order) => {
            const status = ORDER_STATUS_LABEL[order.orderStatus as OrderStatus];
            return (
              <li key={order.id} className="rounded-[10px] bg-surface p-[10px]">
                <div className="flex items-center justify-between gap-[8px]">
                  <p className="truncate text-[14px] font-semibold text-ink">#{order.referenceCode} · {order.serviceName}</p>
                  <span className={`shrink-0 text-[12px] font-semibold ${status?.className ?? ''}`}>{status?.text ?? order.orderStatus}</span>
                </div>
                <p className="mt-[2px] text-[12px] font-medium text-muted">
                  {formatDate(order.createdAt)} · {formatTaka(order.totalPrice)}
                  {order.partnerName && ` · ${order.partnerName}`}
                </p>
              </li>
            );
          })}
        </ul>
      </Section>
    </>
  );
}
