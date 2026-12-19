'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { formatTaka } from '@/components/modals/place-order/format-taka';
import { adminEarningsService } from '@/services/partner-wallet.service';
import { useOrderPanelStore } from '@/store/useOrderPanelStore';
import { User } from '@/types/auth.types';
import { AdminEarningsReport } from '@/types/partner-earnings.types';
import { ChipRow } from '../../ChipRow';
import { SupportAvatar } from '../../support/SupportAvatar';
import { StaffSidebarHeader } from '../AdminProfileHeader';
import { SidebarHeaderBar } from '../../SidebarHeaderBar';
import { PartnerOrderChargeCard } from './PartnerOrderChargeCard';
import { BkashNumberCard } from './BkashNumberCard';
import { PlatformCommissionCard } from './PlatformCommissionCard';
import { PartnerDueLimitCard } from './PartnerDueLimitCard';
import { StatTile } from '../../partner/earnings/StatTile';
import { formatMonthLabel, formatNumber } from '../../partner/earnings/earnings-format';

import { LoadingState } from '@/components/ui/BrandLoader';
import { SidebarEmpty, SidebarError } from '../../SidebarList';
import { useT } from '@/lib/i18n';
type Tab = 'SUMMARY' | 'MONTHLY' | 'PARTNERS';
const TABS = [
  { id: 'SUMMARY', label: 'Summary' },
  { id: 'MONTHLY', label: 'Monthly' },
  { id: 'PARTNERS', label: 'By partner' },
] as const;

const sectionTitleClass = 'mb-[8px] mt-[20px] text-[13px] font-semibold uppercase tracking-[0.4px] text-muted';
const percent = (value: number) => `${formatNumber(value, 2)}%`;

/*
 * Admin's Earnings tab: the platform's commission income (after approved parts / costs), the last six months,
 * each partner's share, and the money between the platform and partners (dues owed to us, balances we owe).
 * A partner row opens their details, where the commission percent is set.
 */
export function AdminEarningsSidebar({ user, onPartnerOpened }: { user: User; onPartnerOpened: () => void }) {
  const t = useT();
  const [tab, setTab] = useState<Tab>('SUMMARY');
  const { data, isLoading, isError } = useQuery({ queryKey: ['admin-earnings', user.id], queryFn: adminEarningsService.report, refetchInterval: 60000 });

  return (
    <>
      <SidebarHeaderBar>
        <StaffSidebarHeader user={user} />
      </SidebarHeaderBar>
      <h2 className="shrink-0 px-[16px] pt-[14px] text-[18px] font-semibold tracking-[-0.36px] text-ink">{t('Earnings')}</h2>
      <ChipRow chips={TABS} activeId={tab} onSelect={setTab} label={t('Earnings')} />

      <div className="min-h-0 flex-1 overflow-y-auto px-[16px] pb-[24px]">
        {isLoading && <LoadingState />}
        {isError && <SidebarError>{t('The earnings could not be loaded.')}</SidebarError>}
        {data && tab === 'SUMMARY' && <Summary report={data} />}
        {data && tab === 'MONTHLY' && <Monthly report={data} />}
        {data && tab === 'PARTNERS' && <Partners report={data} onPartnerOpened={onPartnerOpened} />}
      </div>
    </>
  );
}

function Summary({ report }: { report: AdminEarningsReport }) {
  const t = useT();
  const { summary, wallets } = report;
  const change = summary.thisMonth - summary.lastMonth;

  return (
    <>
      <div className="rounded-[14px] bg-secondary p-[16px]">
        <p className="text-[13px] font-semibold text-ink">{t('Total commission income')}</p>
        <p className="mt-[2px] text-[28px] font-semibold tracking-[-0.6px] text-ink">{formatTaka(summary.commissionTotal)}</p>
        <p className="mt-[4px] text-[12px] font-medium text-ink">
          From {formatNumber(summary.completedOrders)} finished orders · {percent(summary.averageCommissionPercent)} of the billed total on average
        </p>
      </div>

      <div className="mt-[12px] grid grid-cols-2 gap-[8px]">
        <StatTile label={t('This month')} value={formatTaka(summary.thisMonth)} hint={`${change >= 0 ? '+' : ''}${formatTaka(change)} against last month`} />
        <StatTile label={t('Expected commission')} value={formatTaka(summary.expectedCommission)} hint={`${formatNumber(summary.activeOrders)} running orders`} />
        <StatTile label={t('Total billed (GMV)')} value={formatTaka(summary.billedTotal)} />
        <StatTile label={t('Partner tips')} value={formatTaka(summary.partnerTips)} hint={t('The partner keeps all of it')} />
        <StatTile label={t('Commission on cash jobs')} value={formatTaka(summary.cashCommission)} hint={t('It arrives when the partner pays the due')} />
        <StatTile label={t('Commission on online jobs')} value={formatTaka(summary.onlineCommission)} hint={t('Kept straight from the payment')} />
        <StatTile label={t('Approved parts / costs')} value={formatTaka(summary.approvedCosts)} />
        <StatTile label={t('Commission lost to costs')} value={formatTaka(summary.commissionReducedByCosts)} />
      </div>

      <p className={sectionTitleClass}>{t('Money with partners')}</p>
      <div className="grid grid-cols-2 gap-[8px]">
        <StatTile label={t('Owed to us')} value={formatTaka(wallets.duesReceivable)} hint={`by ${formatNumber(wallets.partnersWithDue)} partners`} tone={wallets.duesReceivable > 0 ? 'danger' : 'normal'} />
        <StatTile label={t('Partner balances')} value={formatTaka(wallets.partnerBalances)} hint={`owed to ${formatNumber(wallets.partnersWithBalance)} people`} />
        <StatTile label={t('Withdrawals pending')} value={formatTaka(wallets.pendingWithdrawals)} hint={`${formatNumber(wallets.pendingWithdrawalCount)} requests`} />
        <StatTile label={t('Paid out in total')} value={formatTaka(wallets.paidOut)} />
      </div>
      <p className="mt-[10px] text-[12px] font-medium leading-relaxed text-muted">
        Commission is taken from finished orders, after approved parts and costs, at each order&apos;s partner rate. Commission on extra billing from revisions is included.
      </p>

      {/* Both global rates in one place; a partner's own rates are set on their details. */}
      <p className={sectionTitleClass}>{t('Global commission')}</p>
      <div className="flex flex-col gap-[10px]">
        <PlatformCommissionCard />
        <PartnerOrderChargeCard />
        <PartnerDueLimitCard />
        <BkashNumberCard />
      </div>
    </>
  );
}

function Monthly({ report }: { report: AdminEarningsReport }) {
  return (
    <ul className="mt-[4px] divide-y divide-line rounded-[12px] border border-line bg-white">
      {[...report.monthly].reverse().map((row) => (
        <li key={row.month} className="flex items-center justify-between gap-[12px] px-[12px] py-[10px]">
          <span className="flex flex-col">
            <span className="text-[14px] font-semibold text-ink">{formatMonthLabel(row.month)}</span>
            <span className="text-[12px] font-medium text-muted">
              {formatNumber(row.orders)} orders · billed {formatTaka(row.billed)}
            </span>
          </span>
          <span className={`text-[15px] font-semibold ${row.commission > 0 ? 'text-primary' : 'text-muted'}`}>{formatTaka(row.commission)}</span>
        </li>
      ))}
    </ul>
  );
}

function Partners({ report, onPartnerOpened }: { report: AdminEarningsReport; onPartnerOpened: () => void }) {
  const t = useT();
  const openPanel = useOrderPanelStore((state) => state.open);
  if (report.partners.length === 0) return <SidebarEmpty>{t('No order is finished yet.')}</SidebarEmpty>;

  return (
    <div className="mt-[4px] flex flex-col">
      {report.partners.map((partner) => (
        <button
          key={partner.partnerId}
          type="button"
          onClick={() => {
            // The partner's details: their commission percent is changed there.
            openPanel(partner.userId, 'adminMember');
            onPartnerOpened();
          }}
          className="flex w-full cursor-pointer items-center gap-[12px] rounded-[12px] p-[10px] text-left transition-colors hover:bg-surface"
        >
          <SupportAvatar name={partner.name} photo={null} />
          <span className="flex min-w-0 flex-1 flex-col gap-[2px]">
            <span className="flex items-center justify-between gap-[8px]">
              <span className="truncate text-[15px] font-semibold tracking-[-0.3px] text-ink">{partner.name}</span>
              <span className="shrink-0 text-[15px] font-semibold text-primary">{formatTaka(partner.commission)}</span>
            </span>
            <span className="flex items-center justify-between gap-[8px] text-[12px] font-medium text-muted">
              <span className="truncate">
                Rate {percent(partner.commissionRate)} · {formatNumber(partner.orders)} orders · billed {formatTaka(partner.billed)}
              </span>
              <span className="shrink-0">{formatTaka(partner.thisMonth)} this month</span>
            </span>
            {partner.walletBalance !== 0 && (
              <span className={`text-[12px] font-semibold ${partner.walletBalance < 0 ? 'text-[#d64545]' : 'text-ink'}`}>
                {partner.walletBalance < 0 ? `Due ${formatTaka(-partner.walletBalance)}` : `Balance ${formatTaka(partner.walletBalance)}`}
              </span>
            )}
          </span>
        </button>
      ))}
    </div>
  );
}
