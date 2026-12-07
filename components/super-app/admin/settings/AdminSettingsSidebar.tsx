'use client';

import { HugeiconsIcon, IconSvgElement } from '@hugeicons/react';
import { Image01Icon, LegalDocument01Icon } from '@hugeicons/core-free-icons';
import { useStaffPermissions } from '@/hooks/useStaffPermissions';
import { useOrderPanelStore } from '@/store/useOrderPanelStore';
import { User } from '@/types/auth.types';
import { CustomerSidebarTop } from '../../CustomerSidebarTop';
import { StaffSidebarHeader } from '../AdminProfileHeader';

/*
 * The rail's settings tab (owner, 2026-12-07): the app's own content in one list, each opening its editor on the right.
 * - "প্রোভাইডারের শর্তাবলি": the terms providers accept (staff who review KYC; only an admin may publish).
 * - "লগইনের আগের ব্যানার": the pictures, videos and audio visitors see before they log in (admin).
 * A new item of this kind (app content an admin edits) goes here as one more row.
 */
export function AdminSettingsSidebar({ user, onOpened, onOpenAuth }: { user: User; onOpened: () => void; onOpenAuth: () => void }) {
  const { canReviewKyc, canManageWelcomeBanner } = useStaffPermissions();
  const openKind = useOrderPanelStore((state) => state.kind);
  const openPanel = useOrderPanelStore((state) => state.open);
  const open = (kind: 'adminProviderTerms' | 'adminWelcomeBanner') => {
    openPanel(null, kind);
    onOpened();
  };

  return (
    <>
      <CustomerSidebarTop
        isAuthenticated
        user={user}
        onOpenAuth={onOpenAuth}
        searchQuery=""
        onSearchChange={() => {}}
        onSearchFocus={() => {}}
        onSearchBlur={() => {}}
        activeFilterChip="All"
        onSelectFilterChip={() => {}}
        categoryNames={[]}
        isSearchCollapsed
        hideChips
        profileSlot={<StaffSidebarHeader user={user} />}
      />

      {/* Plain rows like the order and service lists: no box, no border, no heading (the rail icon says "settings"). */}
      <div className="min-h-0 flex-1 overflow-y-auto px-[16px] pb-[8px] pt-[8px]">
          {canReviewKyc && (
            <SettingRow
              icon={LegalDocument01Icon}
              title="প্রোভাইডারের শর্তাবলি"
              hint="যে নিয়ম মেনে প্রোভাইডার কাজ করতে রাজি হন"
              isOpen={openKind === 'adminProviderTerms'}
              onClick={() => open('adminProviderTerms')}
            />
          )}
          {canManageWelcomeBanner && (
            <SettingRow
              icon={Image01Icon}
              title="লগইনের আগের ব্যানার"
              hint="লগইনের আগে ভিজিটর যে ছবি, ভিডিও, অডিও দেখেন"
              isOpen={openKind === 'adminWelcomeBanner'}
              onClick={() => open('adminWelcomeBanner')}
            />
          )}
      </div>
    </>
  );
}

function SettingRow({ icon, title, hint, isOpen, onClick }: { icon: IconSvgElement; title: string; hint: string; isOpen: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-current={isOpen ? 'page' : undefined}
      className={`mb-[4px] flex w-full cursor-pointer items-center gap-[12px] rounded-[16px] px-[12px] py-[14px] text-left transition-colors ${isOpen ? 'bg-surface' : 'hover:bg-surface/60'}`}
    >
      <span className="chip-soft flex size-[48px] shrink-0 items-center justify-center rounded-full text-ink">
        <HugeiconsIcon icon={icon} size={22} strokeWidth={1.8} />
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-[4px]">
        <span className="truncate text-[15px] font-semibold tracking-[-0.3px] text-ink">{title}</span>
        <span className="truncate text-[13px] font-medium text-muted">{hint}</span>
      </span>
    </button>
  );
}
