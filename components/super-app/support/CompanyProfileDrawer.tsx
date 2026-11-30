'use client';

import { AuthDrawerShell } from '@/components/modals/auth/AuthDrawerShell';
import { ProfilePhoto } from '@/components/modals/profile/ProfileView';
import { CompanyProfile } from '@/services/company-profile.service';
import { CompanyInfoView } from './CompanyInfoView';

/*
 * The company's profile in the right-hand drawer, read-only, opened from a member's Support chat: logo, name, tagline,
 * about and the store reviews. Before an admin fills it in, it shows plain "Support" and how to reach the team.
 */
export function CompanyProfileDrawer({ profile, onClose }: { profile: CompanyProfile; onClose: () => void }) {
  return (
    <AuthDrawerShell title="Company Info" onClose={onClose} avatar={<ProfilePhoto photoUrl={profile.logoUrl} isLogo />}>
      <CompanyInfoView profile={profile} />
    </AuthDrawerShell>
  );
}
