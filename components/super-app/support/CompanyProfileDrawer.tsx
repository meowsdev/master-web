'use client';

import { AuthDrawerShell } from '@/components/modals/auth/AuthDrawerShell';
import { ProfilePhoto } from '@/components/modals/profile/ProfileView';
import { CompanyProfile } from '@/services/company-profile.service';
import { showcaseOf } from '@/lib/company-showcase';
import { CompanyInfoView } from './CompanyInfoView';
import { CompanySocialLinks } from './CompanySocialLinks';

/*
 * The company's profile in the right-hand drawer, read-only, opened from a member's Support chat: logo, name, tagline,
 * about and the store reviews. Before an admin fills it in, it shows plain "Support" and how to reach the team.
 */
export function CompanyProfileDrawer({ profile, onClose }: { profile: CompanyProfile; onClose: () => void }) {
  return (
    <AuthDrawerShell
      title="Company Info"
      onClose={onClose}
      avatar={
        // The logo in the middle; the social media icons stacked down the right side beside it.
        <div className="relative flex w-full justify-center">
          <ProfilePhoto photoUrl={profile.logoUrl} isLogo />
          <div className="absolute right-0 top-0">
            <CompanySocialLinks social={showcaseOf(profile.showcase).social} />
          </div>
        </div>
      }
    >
      <CompanyInfoView profile={profile} />
    </AuthDrawerShell>
  );
}
