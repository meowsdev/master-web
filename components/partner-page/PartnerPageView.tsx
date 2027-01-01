'use client';

import { useEffect } from 'react';
import { isNarrowScreen } from '@/lib/is-narrow';
import { useT } from '@/lib/i18n';
import type { PartnerPage } from '@/services/partner-page.service';
import { useOrderPanelStore } from '@/store/useOrderPanelStore';
import { PartnerIdentity } from './PartnerIdentity';
import { PartnerReviews } from './PartnerReviews';
import { PartnerShowcaseView } from './PartnerShowcaseView';
import { PartnerStats } from './PartnerStats';
import { PartnerPageActions } from './PartnerPageActions';
import { PartnerWorkSection } from './PartnerWorkSection';
import { VisitBeacon } from './VisitBeacon';

/**
 * A partner's public profile **in the middle of the app**, where the welcome screen would be (owner's
 * screen, 2027-01-01). The same page a share link opens and the one a partner's card in the list opens
 * (`PartnerPageCanvas`): one page, read from either side.
 *
 * The page a share link opens is the app itself, logged out: the same rail, the same list with its search,
 * its Home & Field / Digital tabs and its category chips all working, and the same Company Info drawer on
 * the right. Nothing about it is a second design -- `app/p/[username]` mounts the one app page and hands it
 * this profile, and the only difference a visitor could ever notice is what the middle shows.
 *
 * So choosing a service in the list still opens that service's chat, exactly as it does for any visitor;
 * this is what the middle shows until they do.
 */
export function PartnerPageView({ profile, openCompanyInfo = false }: { profile: PartnerPage; openCompanyInfo?: boolean }) {
  const t = useT();
  const partnerName = profile.companyName || profile.name || t('this partner');
  const openPanel = useOrderPanelStore((state) => state.open);

  /*
   * The company's information opens beside the profile, as it does when the rail's logo is pressed -- the
   * owner's screen has both at once. Not on a phone: there the drawer covers the middle, and the visitor
   * came to read the partner, not the company. They still have the rail's logo.
   *
   * Only for a share link (`openCompanyInfo`): a client tapping partner after partner in the list is not
   * introduced to the company each time.
   */
  useEffect(() => {
    if (openCompanyInfo && !isNarrowScreen()) openPanel(null, 'companyProfile');
  }, [openCompanyInfo, openPanel]);

  return (
    <div className="flex h-full min-h-0 flex-1 flex-col overflow-y-auto bg-surface">
      <div className="mx-auto w-full max-w-[760px] px-[16px] py-[32px] sm:py-[40px]">
        <PartnerIdentity profile={profile} />

        <div className="mt-[24px]">
          <PartnerStats profile={profile} />
        </div>

        {/*
          * What they do, then the way to give them work. The one loud thing is the order, not a message: a
          * client who has ordered nothing from this partner has nothing to say to them yet (owner,
          * 2027-01-01). A visitor with no account is asked to join inside the order form, at its last step.
          */}
        <PartnerWorkSection page={profile} />
        <PartnerPageActions partnerUserId={profile.userId} />

        <PartnerShowcaseView showcase={profile.showcase} name={partnerName} />
        <PartnerReviews reviews={profile.reviews} total={profile.reviewCount} />
      </div>
      <VisitBeacon visitId={profile.visitId} />
    </div>
  );
}
