'use client';

import { ReactNode } from 'react';
import { useT } from '@/lib/i18n';
import { OrderStatus } from '@/types/order.types';
import { MemberStatus } from '@/types/admin-member.types';
import { ORDER_STATUS_LABEL } from '../../order-history/order-status';

/* Small building blocks shared by the partner, specialist and client detail sections. */

export function Section({ title, children }: { title: string; children: ReactNode }) {
  const t = useT();

  return (
    <section className="border-t border-line py-[16px]">
      <h4 className="mb-[10px] text-[13px] font-semibold uppercase tracking-[0.4px] text-muted">{t(title)}</h4>
      {children}
    </section>
  );
}

export function Fact({ label, children }: { label: string; children: ReactNode }) {
  const t = useT();

  return (
    <div className="flex items-start justify-between gap-[16px] py-[4px] text-[14px]">
      <span className="shrink-0 font-medium text-muted">{t(label)}</span>
      <span className="min-w-0 break-words text-right font-semibold text-ink">{children}</span>
    </div>
  );
}

const STATUS_BADGE: Record<MemberStatus, { text: string; className: string }> = {
  ACTIVE: { text: 'Active', className: 'bg-secondary text-ink' },
  INACTIVE: { text: 'Inactive', className: 'bg-surface text-muted' },
  SUSPENDED: { text: 'Blocked', className: 'bg-[#fff4e5] text-[#b7791f]' },
  BANNED: { text: 'Banned', className: 'bg-[#fde8e8] text-[#d64545]' },
};

export function StatusBadges({ status, isRestricted }: { status: MemberStatus; isRestricted: boolean }) {
  const t = useT();
  const badge = STATUS_BADGE[status];
  return (
    <span className="flex flex-wrap gap-[6px]">
      <span className={`rounded-full px-[8px] py-[2px] text-[12px] font-semibold ${badge.className}`}>{t(badge.text)}</span>
      {isRestricted && <span className="rounded-full bg-[#fff4e5] px-[8px] py-[2px] text-[12px] font-semibold text-[#b7791f]">{t('Restricted')}</span>}
    </span>
  );
}

/** "Complete 4 · Cancel 1": how many orders ended up where. */
export function OrderCounts({ byStatus }: { byStatus: Record<string, number> }) {
  const t = useT();
  const entries = Object.entries(byStatus).filter(([, count]) => count > 0);
  if (entries.length === 0) return <p className="text-[14px] font-medium text-muted">{t('No orders yet.')}</p>;
  return (
    <p className="flex flex-wrap gap-x-[14px] gap-y-[2px] text-[14px] font-semibold text-ink">
      {entries.map(([status, count]) => {
        const label = ORDER_STATUS_LABEL[status as OrderStatus];
        return (
          <span key={status}>
            <span className={label?.className}>{t(label?.text ?? status)}</span> {count}
          </span>
        );
      })}
    </p>
  );
}

/** Same review list the members see on their own profile. */
export { ReviewList } from '../../reviews/ReviewList';

export const formatDate = (isoDate: string) => new Date(isoDate).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
