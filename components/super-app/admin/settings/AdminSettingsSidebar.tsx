'use client';

import { HugeiconsIcon, IconSvgElement } from '@hugeicons/react';
import { Building03Icon, CustomerSupportIcon, DashboardSquare01Icon, Image01Icon, LegalDocument01Icon, Link01Icon, Note01Icon, SmartPhone01Icon, StarIcon } from '@hugeicons/core-free-icons';
import { COMPANY_SECTIONS, CompanySectionKey } from './CompanySectionPanel';
import { useStaffPermissions } from '@/hooks/useStaffPermissions';
import { useOrderPanelStore } from '@/store/useOrderPanelStore';
import { SITE_PAGES } from '../site-pages/site-page-list';
import { User } from '@/types/auth.types';
import { ClientSidebarTop } from '../../ClientSidebarTop';
import { StaffSidebarHeader } from '../AdminProfileHeader';
import { useT } from '@/lib/i18n';

/*
 * The rail's settings tab (owner, 2026-12-07): the app's own content in one list, each opening its editor on the right.
 * - "Support": the picture, name and tagline members see on their Support chat. It stands alone (owner,
 *   2026-12-18): the company profile never stands in for it.
 * - "Company Profile": logo, name, tagline (its "about" is the About Us page); moved here from the admin's own profile drawer (owner, 2026-12-07).
 *   Its other parts are rows of their own: App download, the Support page's sections, store reviews; the hotline
 *   and social media are inside "Contact Us" (one contact row). Admin (canEditCompanyProfile).
 * - "Link share card": the title, wording and pictures a shared link shows, and the browser tab's icon (admin).
 * - "Partner terms": the terms partners accept (admin only).
 * - "Banner before login": the pictures, videos and audio visitors see before they log in (admin).
 * - The website's information pages (owner, 2026-12-07; SSLCommerz asks for them): About Us, Contact Us, Terms &
 *   Conditions, Privacy Policy, Return & Refund Policy, Delivery Policy (admin; canEditCompanyProfile).
 * A new item of this kind (app content an admin edits) goes here as one more row.
 */
export function AdminSettingsSidebar({ user, onOpened, onOpenAuth }: { user: User; onOpened: () => void; onOpenAuth: () => void }) {
  const t = useT();
  const { canEditPartnerTerms, canManageWelcomeBanner, canEditCompanyProfile } = useStaffPermissions();
  const openTarget = useOrderPanelStore((state) => state.orderId);
  const openKind = useOrderPanelStore((state) => state.kind);
  const openPanel = useOrderPanelStore((state) => state.open);
  const open = (kind: 'adminCompanyProfile' | 'adminCompanySection' | 'adminPartnerTerms' | 'adminWelcomeBanner' | 'adminSitePage' | 'adminOrderConfirmNotice' | 'adminSiteMeta', target: string | null = null) => {
    openPanel(target, kind);
    onOpened();
  };

  return (
    <>
      <ClientSidebarTop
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
          {canEditCompanyProfile && (
            <SettingRow
              icon={Building03Icon}
              title={t('Company Profile')}
              hint={t('Logo, name, tagline')}
              isOpen={openKind === 'adminCompanyProfile'}
              onClick={() => open('adminCompanyProfile')}
            />
          )}
          {/* The rest of the company profile, one part per row (owner, 2026-12-07). */}
          {canEditCompanyProfile &&
            (Object.keys(COMPANY_SECTIONS) as CompanySectionKey[]).map((key) => (
              <SettingRow
                key={key}
                icon={COMPANY_SECTION_ICON[key]}
                title={t(COMPANY_SECTIONS[key].name)}
                hint={t(COMPANY_SECTIONS[key].hint)}
                isOpen={openKind === 'adminCompanySection' && openTarget === key}
                onClick={() => open('adminCompanySection', key)}
              />
            ))}
          {canEditPartnerTerms && (
            <SettingRow
              icon={LegalDocument01Icon}
              title={t('Partner terms')}
              hint={t('The rules a partner agrees to')}
              isOpen={openKind === 'adminPartnerTerms'}
              onClick={() => open('adminPartnerTerms')}
            />
          )}
          {/* What the client sees the moment they confirm an order: the advance offer and the notice. */}
          {canEditCompanyProfile && (
            <SettingRow
              icon={Note01Icon}
              title={t('After an order is confirmed')}
              hint={t('The advance offer and the client notice')}
              isOpen={openKind === 'adminOrderConfirmNotice'}
              onClick={() => open('adminOrderConfirmNotice')}
            />
          )}
          {/* What Facebook, WhatsApp and the rest show when the website's address is shared. */}
          {canEditCompanyProfile && (
            <SettingRow
              icon={Link01Icon}
              title={t('Link share card')}
              hint={t('The picture and words a shared link shows')}
              isOpen={openKind === 'adminSiteMeta'}
              onClick={() => open('adminSiteMeta')}
            />
          )}
          {canManageWelcomeBanner && (
            <SettingRow
              icon={Image01Icon}
              title={t('Banner before login')}
              hint={t('What a visitor sees before logging in')}
              isOpen={openKind === 'adminWelcomeBanner'}
              onClick={() => open('adminWelcomeBanner')}
            />
          )}
          {canEditCompanyProfile &&
            SITE_PAGES.map((page) => (
              <SettingRow
                key={page.key}
                icon={page.icon}
                title={page.name}
                hint={page.hint}
                isOpen={openKind === 'adminSitePage' && openTarget === page.key}
                onClick={() => open('adminSitePage', page.key)}
              />
            ))}
      </div>
    </>
  );
}

const COMPANY_SECTION_ICON: Record<CompanySectionKey, IconSvgElement> = {
  SUPPORT: CustomerSupportIcon,
  APP: SmartPhone01Icon,
  SECTIONS: DashboardSquare01Icon,
  REVIEWS: StarIcon,
};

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
