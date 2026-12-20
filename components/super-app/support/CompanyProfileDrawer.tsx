'use client';

import { SidePanelShell } from '@/components/modals/SidePanelShell';
import { ProfilePhoto } from '@/components/modals/profile/ProfileView';
import { CompanyProfile } from '@/services/company-profile.service';
import { showcaseOf } from '@/lib/company-showcase';
import { useInfoPageStore, CompanyPageKey } from '@/store/useInfoPageStore';
import { useHomeViewStore } from '@/store/useHomeViewStore';
import { CompanyInfoView } from './CompanyInfoView';
import { CompanySocialLinks } from './CompanySocialLinks';
import { useT } from '@/lib/i18n';

/** Phones and small tablets: the drawer covers the middle area, so it steps aside for the page. */
const isWideScreen = () => typeof window !== 'undefined' && window.matchMedia('(min-width: 1400px)').matches;

/*
 * The company's profile in the right-hand drawer, read-only, opened from a member's Support chat or the guest's logo:
 * logo, name, tagline, the information page tabs, the trust sections, contact, and the website's links at the end.
 * A tab opens its page in the middle (chat) area (owner, 2026-12-08); where the drawer would cover it, the drawer
 * closes. Before an admin fills it in, it shows plain "Support" and how to reach the team.
 */
export function CompanyProfileDrawer({ profile, onClose }: { profile: CompanyProfile; onClose: () => void }) {
  const t = useT();
  const openPage = (key: CompanyPageKey) => {
    useInfoPageStore.getState().open(key);
    if (!isWideScreen()) onClose();
  };
  const openHome = () => {
    useInfoPageStore.getState().close();
    useHomeViewStore.getState().open();
    if (!isWideScreen()) onClose();
  };

  return (
    <SidePanelShell title={t('Company Info')} onClose={onClose} showStoreBadges>
      <div className="flex flex-col items-center gap-[32px]">
        {/* The logo in the middle; the social media icons stacked down the right side beside it. A grid, so a long
            column of icons makes the row taller instead of running over the info below. */}
        <div className="grid w-full grid-cols-[1fr_auto_1fr] items-start">
          <div className="col-start-2">
            <ProfilePhoto photoUrl={profile.logoUrl} isLogo />
          </div>
          <div className="justify-self-end">
            <CompanySocialLinks social={showcaseOf(profile.showcase).social} />
          </div>
        </div>
        <div className="flex w-full flex-col items-center px-[12px] sm:px-[16px]">
          <CompanyInfoView profile={profile} onOpenPage={openPage} onOpenHome={openHome} />
        </div>
      </div>
    </SidePanelShell>
  );
}
