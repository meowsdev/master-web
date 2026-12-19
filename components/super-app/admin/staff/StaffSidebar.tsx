'use client';

import { useMemo, useState } from 'react';
import { STAFF_ROLE_LABEL, useStaffAccounts } from '@/hooks/useStaffAccounts';
import { useOrderPanelStore } from '@/store/useOrderPanelStore';
import { User } from '@/types/auth.types';
import { ClientSidebarTop } from '../../ClientSidebarTop';
import { SupportAvatar } from '../../support/SupportAvatar';
import { StaffSidebarHeader } from '../AdminProfileHeader';

import { LoadingState } from '@/components/ui/BrandLoader';
import { SidebarEmpty, SidebarScroll } from '../../SidebarList';
import { useT } from '@/lib/i18n';
/** The sidebar adds its own "All" chip first. */
const FILTERS = ['Manager', 'Support', 'HR', 'Counselor', 'Closed'] as const;

/* Admin's Staff tab: every office account (search, filter by position), + adds one, a row opens its details. */
export function StaffSidebar({ user, onStaffOpened, onOpenAuth }: { user: User; onStaffOpened: () => void; onOpenAuth: () => void }) {
  const t = useT();
  const { staff, isLoading } = useStaffAccounts(user.id);
  const openPanel = useOrderPanelStore((state) => state.open);
  const openId = useOrderPanelStore((state) => (state.kind === 'adminStaff' ? state.orderId : null));
  const [searchQuery, setSearchQuery] = useState('');
  const [filter, setFilter] = useState<string>('All');

  const visible = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return staff
      .filter((person) => (filter === 'All' ? true : filter === 'Closed' ? person.status !== 'ACTIVE' : STAFF_ROLE_LABEL[person.role] === filter))
      .filter((person) => !query || `${person.name ?? ''} ${person.mobileNumber}`.toLowerCase().includes(query));
  }, [staff, filter, searchQuery]);

  return (
    <>
      <ClientSidebarTop
        isAuthenticated
        user={user}
        onOpenAuth={onOpenAuth}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        onSearchFocus={() => {}}
        onSearchBlur={() => {}}
        activeFilterChip={filter}
        onSelectFilterChip={setFilter}
        categoryNames={[...FILTERS]}
        isSearchCollapsed={false}
        searchPlaceholder={t('Search by name or number...')}
        profileSlot={<StaffSidebarHeader user={user} action={{ label: t('Add a new staff member'), onClick: () => openPanel(null, 'adminAddStaff') }} />}
      />

      <SidebarScroll>
        {!isLoading && <p className="px-[10px] pb-[4px] pt-[8px] text-[13px] font-semibold text-muted">{t('Staff in total:')} {visible.length.toLocaleString('en-GB')}</p>}
        {isLoading && <LoadingState />}
        {!isLoading && visible.length === 0 && <SidebarEmpty>{t('No staff member was found.')}</SidebarEmpty>}
        {visible.map((person) => {
          const name = person.name || person.mobileNumber;
          const isOff = person.status !== 'ACTIVE';
          return (
            <button
              key={person.id}
              type="button"
              onClick={() => {
                openPanel(person.id, 'adminStaff');
                onStaffOpened();
              }}
              className={`flex w-full cursor-pointer items-center gap-[12px] rounded-[12px] p-[10px] text-left transition-colors hover:bg-surface ${openId === person.id ? 'bg-surface' : ''}`}
            >
              <SupportAvatar name={name} photo={null} />
              <span className="flex min-w-0 flex-1 flex-col gap-[2px]">
                <span className="flex items-center justify-between gap-[8px]">
                  <span className="truncate text-[15px] font-semibold tracking-[-0.3px] text-ink">{name}</span>
                  <span className={`shrink-0 text-[12px] font-semibold ${isOff ? 'text-[#d64545]' : 'text-primary'}`}>{isOff ? t('Closed') : t(STAFF_ROLE_LABEL[person.role] ?? person.role)}</span>
                </span>
                <span className="truncate text-[13px] font-medium text-muted">
                  {person.mobileNumber}
                  {!person.isVerified && ` · ${t('has not logged in yet')}`}
                </span>
              </span>
            </button>
          );
        })}
      </SidebarScroll>
    </>
  );
}
