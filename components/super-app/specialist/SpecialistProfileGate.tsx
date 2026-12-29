'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { toast } from 'sonner';
import { ProfileEditorModal } from '@/components/modals/ProfileEditorModal';
import { authService } from '@/services/auth.service';
import { serviceAssigneeService } from '@/services/service-assignee.service';
import { User } from '@/types/auth.types';
import { translate } from '@/lib/i18n';

/**
 * What a specialist must have on their account before they can work (owner, 2026-12-17): who they are, where they
 * are and what work they can do. Named the way the person reads them, so the list can be shown as it is.
 */
export function specialistProfileMissing(user: User, hasSkills: boolean): string[] {
  const missing: string[] = [];
  if (!user.name?.trim()) missing.push(translate('your full name'));
  if (!user.profilePhoto) missing.push(translate('a profile photo'));
  if (!user.districtId || !user.upazilaId) missing.push(translate('your district and upazila'));
  if (!user.addresses?.some((address) => address.isDefault && address.addressText?.trim())) missing.push(translate('your address'));
  if (!hasSkills) missing.push(translate('the work you can do'));
  return missing;
}

/*
 * A specialist who logs in with an unfinished profile is taken straight to it (owner, 2026-12-17): the profile
 * form opens over everything, with what is still missing listed at the top, plus the work they can do. Saving the
 * last missing piece closes it by itself — nothing has to be pressed to go on.
 *
 * It can be closed, like any other panel (owner, 2026-12-29). Being held in a panel with no cross and no reason
 * given is what made it feel broken; closing it now says what is still missing, and the form is one tap away on
 * the rail. It opens again on the next sign-in while anything is missing.
 *
 * It is the same form as Edit Profile (ProfileEditorModal), opened in its "must complete" mode; nothing here is a
 * screen of its own.
 */
export function SpecialistProfileGate({ user, onUserUpdated, onLogout }: { user: User; onUserUpdated: (user: User) => void; onLogout: () => void }) {
  // The work they can do is saved apart from the account, so it is asked for here as well.
  const { data: skills, isLoading } = useQuery({
    queryKey: ['partner-my-skills', user.id],
    queryFn: serviceAssigneeService.getMySkills,
  });
  /*
   * The answer to a login carries no addresses, only the one to "who am I" does, so a specialist whose address is
   * saved would be asked for it again until the next reload. Read once from the server when the signed-in user
   * does not carry them; what a save gives back does, and is used as it is.
   */
  const hasAddressList = user.addresses !== undefined;
  const { data: fresh, isLoading: isLoadingMe } = useQuery({
    queryKey: ['specialist-profile-gate', user.id],
    queryFn: authService.getMe,
    enabled: !hasAddressList,
  });
  const checked = hasAddressList ? user : (fresh ?? user);

  // Closed by hand: it stays closed until the next sign-in, so nobody is held in a panel they cannot leave.
  const [isClosed, setIsClosed] = useState(false);

  // Nothing is shown while this is unknown: a half-read profile must never lock a specialist out by mistake.
  if (isLoading || (!hasAddressList && isLoadingMe)) return null;
  const missing = specialistProfileMissing(checked, (skills?.length ?? 0) > 0);
  if (missing.length === 0 || isClosed) return null;

  return (
    <ProfileEditorModal
      isOpen
      mustComplete
      missing={missing}
      user={checked}
      onUserUpdated={onUserUpdated}
      onClose={() => {
        setIsClosed(true);
        // What is left, said once on the way out; the profile panel on the rail reopens the same form.
        toast.warning(`${translate('Still needed:')} ${missing.join(', ')}`);
      }}
      isDarkMode={false}
      onLogout={onLogout}
    />
  );
}
