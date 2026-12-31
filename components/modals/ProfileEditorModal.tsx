'use client';

import React, { useState } from 'react';
import { PANEL_ICON_COLUMN_CLASS, PanelIconButton } from '@/components/super-app/PanelIconButton';
import { LanguageToggleButton } from '@/components/super-app/LanguageToggleButton';
import { toast } from 'sonner';
import { HugeiconsIcon } from '@hugeicons/react';
import { Cancel01Icon, Logout01Icon, Notification01Icon, NotificationOff01Icon, PencilEdit02Icon } from '@hugeicons/core-free-icons';
import { authService } from '@/services/auth.service';
import { userAddressService } from '@/services/user-address.service';
import { User as UserType, UserRole } from '@/types/auth.types';
import { AuthDrawerShell } from '@/components/modals/auth/AuthDrawerShell';
import { SwitchAccountButton, SwitchAccountState } from '@/components/super-app/switch-account/SwitchAccountButton';
import { ProfilePhoto, ProfileView } from '@/components/modals/profile/ProfileView';
import { CreateAccountForm, ProfileDraft } from '@/components/modals/auth/CreateAccountForm';
import { PartnerAreasSection } from '@/components/modals/profile/PartnerAreasSection';
import { PartnerShowcaseSection } from '@/components/modals/profile/PartnerShowcaseSection';
import { PartnerSkillsSection } from '@/components/modals/profile/PartnerSkillsSection';
import { PartnerVerifiedDetails, ProfileLockedNotes } from '@/components/modals/profile/ProfileLockedDetails';
import { useT, translate} from '@/lib/i18n';

interface ProfileEditorModalProps {
  isOpen: boolean;
  onClose: () => void;
  user: UserType | null;
  onUserUpdated: (updatedUser: UserType) => void;
  isDarkMode: boolean;
  /** Shown as a "Log out" link under the form. */
  onLogout?: () => void;
  /** Message and order sounds on or off: one row above Log out. */
  soundEnabled?: boolean;
  onToggleSound?: () => void;
  /** Members: phones show a Switch Account button here (wider screens have it in the chat area's header). */
  switchAccount?: SwitchAccountState;
  /**
   * A specialist whose profile is not filled in yet (owner, 2026-12-17): the panel opens straight on the form,
   * with what is still missing listed at the top. It closes like any other panel (owner, 2026-12-29: being held
   * in it with nothing said is what made it feel broken); the gate behind it says what is left when it goes.
   */
  mustComplete?: boolean;
  /** What is still missing, in the applicant's own words, listed above the form in that mode. */
  missing?: string[];
}

/*
 * The signed-in person's profile panel. It opens read-only (ProfileView: details, Edit button, completed
 * orders, rating, spent or earned, reviews). Editing uses the exact same panel and form as joining
 * (see AuthModal), pre-filled with the signed-in user's details.
 * The content is its own component so every open starts from fresh values.
 */
export function ProfileEditorModal({ isOpen, onClose, user, onUserUpdated, onLogout, soundEnabled, onToggleSound, switchAccount, mustComplete, missing }: ProfileEditorModalProps) {
  if (!isOpen || !user) return null;
  return (
    <ProfileEditorContent key={user.id} user={user} onClose={onClose} onUserUpdated={onUserUpdated} onLogout={onLogout} soundEnabled={soundEnabled} onToggleSound={onToggleSound} switchAccount={switchAccount} mustComplete={mustComplete} missing={missing} />
  );
}

interface ProfileEditorContentProps {
  user: UserType;
  onClose: () => void;
  onUserUpdated: (updatedUser: UserType) => void;
  onLogout?: () => void;
  soundEnabled?: boolean;
  onToggleSound?: () => void;
  switchAccount?: SwitchAccountState;
  mustComplete?: boolean;
  missing?: string[];
}

function ProfileEditorContent({ user, onClose, onUserUpdated, onLogout, soundEnabled, onToggleSound, switchAccount, mustComplete, missing = [] }: ProfileEditorContentProps) {
  // The panel opens on the read-only profile; Edit Profile switches to the form, and saving comes back here.
  // A profile that has to be completed first opens on the form and never leaves it.
  const t = useT();
  const [mode, setMode] = useState<'view' | 'edit'>(mustComplete ? 'edit' : 'view');
  const [isSaving, setIsSaving] = useState(false);
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);

  // A picture chosen on the profile circle is uploaded and saved at once: no Save button.
  const changePhoto = async (file: File) => {
    // Shrunk before upload (lib/image-compress), so a camera photo of up to 20MB is fine.
    if (file.size > 20 * 1024 * 1024) {
      toast.error(translate('The picture cannot be larger than 20MB'));
      return;
    }
    setIsUploadingPhoto(true);
    try {
      const url = await authService.uploadProfilePhoto(file);
      const updatedUser = await authService.completeProfile({ profilePhoto: url });
      onUserUpdated(updatedUser);
      toast.success(translate('Profile photo updated'));
    } catch (err: unknown) {
      const apiMessage = (err as { response?: { data?: { message?: string | string[] } } })?.response?.data?.message;
      const message = Array.isArray(apiMessage) ? apiMessage[0] : apiMessage;
      toast.error(message || translate('Profile photo could not be updated'));
    } finally {
      setIsUploadingPhoto(false);
    }
  };

  const logoutLink = onLogout && (
    <button
      type="button"
      onClick={() => {
        onClose();
        onLogout();
      }}
      className="flex h-[36px] cursor-pointer items-center gap-[6px] rounded-[10px] px-[12px] text-[14px] font-semibold text-[#d64545] transition-colors hover:bg-[#fdecec]"
    >
      <HugeiconsIcon icon={Logout01Icon} size={18} strokeWidth={1.8} />
      {t('Log out')}
    </button>
  );

  /*
   * The photo in the middle (one click changes it, in both modes), with the mode switch sitting on its lower-right
   * corner: a pencil to edit, a cross to leave the edit without saving (owner, 2026-12-20). On its right, under
   * Log out, a small column: the language switch and the sound switch, one round bell, crossed out when sound is
   * off; pressing it turns sound on or off. (The company profile moved to the rail's Settings tab, owner 2026-12-07.)
   * The column fits beside the photo on phones too.
   */
  const soundButton = onToggleSound && (
    <PanelIconButton
      icon={soundEnabled ? Notification01Icon : NotificationOff01Icon}
      label={soundEnabled ? t('Sound on') : t('Sound off')}
      role="switch"
      isActive={Boolean(soundEnabled)}
      onClick={onToggleSound}
    />
  );


  const avatarRow = (
    <div className="relative flex w-full justify-center">
      <div className="relative">
        <ProfilePhoto photoUrl={user.profilePhoto ?? null} onPick={(file) => void changePhoto(file)} isUploading={isUploadingPhoto} />
        {/* Nothing to switch to while the profile has to be completed: the form is the only screen. */}
        {!mustComplete && (
          <button
            type="button"
            onClick={() => setMode(mode === 'view' ? 'edit' : 'view')}
            title={mode === 'view' ? t('Edit profile') : t('Cancel editing')}
            aria-label={mode === 'view' ? t('Edit profile') : t('Cancel editing')}
            className="absolute bottom-[2px] right-[2px] flex size-[34px] cursor-pointer items-center justify-center rounded-full border border-line bg-white text-ink shadow-[0_2px_8px_rgba(32,41,57,0.12)] transition-colors hover:bg-surface"
          >
            <HugeiconsIcon icon={mode === 'view' ? PencilEdit02Icon : Cancel01Icon} size={17} strokeWidth={1.8} />
          </button>
        )}
      </div>
      <div className={`absolute right-0 top-0 ${PANEL_ICON_COLUMN_CLASS}`}>
        {/* English ⇄ Bangla, for every role (owner, 2026-12-19). */}
        <LanguageToggleButton />
        {soundButton}
      </div>
    </div>
  );

  if (mode === 'view') {
    return (
      <AuthDrawerShell title={t('My Profile')} onClose={onClose} avatar={avatarRow} headerAction={logoutLink}>
        {/* Phones only: the chat area's header (where wider screens switch) is not on screen there. */}
        {switchAccount && (
          <div className="mb-[16px] md:hidden">
            <SwitchAccountButton
              state={switchAccount}
              isFullWidth
              className="h-[40px] w-full cursor-pointer rounded-[10px] border border-chip bg-white text-[14px] font-semibold text-ink"
            />
          </div>
        )}
        <ProfileView user={user} />
      </AuthDrawerShell>
    );
  }

  // The same address the read-only view shows (the default one, or the last order's until one is saved).
  const savedAddress = user.addresses?.find((address) => address.isDefault)?.addressText ?? '';

  const handleSave = async (profile: ProfileDraft) => {
    setIsSaving(true);
    try {
      // The photo saves on its own the moment it is chosen, so Save sends only the fields.
      // The home address has its own API; it is saved first so the profile that comes back already shows it.
      const { addressText, ...fields } = profile;
      if (addressText && addressText !== savedAddress) await userAddressService.saveDefault(addressText);
      const updatedUser = await authService.completeProfile(fields);
      onUserUpdated(updatedUser);
      toast.success(translate('Profile updated successfully! ✨'));
      // Completing a profile stays on the form: the gate itself closes once nothing is missing.
      if (!mustComplete) setMode('view');
    } catch (err: unknown) {
      const apiMessage = (err as { response?: { data?: { message?: string | string[] } } })?.response?.data?.message;
      const message = Array.isArray(apiMessage) ? apiMessage[0] : apiMessage;
      toast.error(message || (err instanceof Error ? err.message : translate('Failed to update profile')));
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <AuthDrawerShell
      title={mustComplete ? t('Complete your profile') : t('Edit Profile')}
      onClose={onClose}
      avatar={avatarRow}
      headerAction={logoutLink}
    >
      {mustComplete && (
        <div className="w-full rounded-[12px] border border-line bg-surface p-[14px]">
          <p className="text-[15px] font-semibold leading-snug tracking-[-0.2px] text-ink">{t('Fill in your profile to start working')}</p>
          {/* What is left, in the person's own words: the panel never says only "something is missing". */}
          {missing.length > 0 && (
            <ul className="mt-[8px] flex flex-col gap-[4px]">
              {missing.map((item) => (
                <li key={item} className="flex items-start gap-[8px] text-[13px] font-normal leading-relaxed text-muted">
                  <span className="mt-[7px] size-[4px] shrink-0 rounded-full bg-muted" />
                  {item}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
      <CreateAccountForm
        phone={user.mobileNumber}
        initialValues={{
          fullName: user.name ?? '',
          username: user.username ?? '',
          districtId: user.districtId ?? null,
          upazilaId: user.upazilaId ?? null,
          addressText: savedAddress,
        }}
        showAddress
        isSaving={isSaving}
        onSave={(profile) => void handleSave(profile)}
      />

      {/* A partner also says here what they offer and where. Both save on their own buttons. */}
      {user.role === UserRole.PARTNER && (
        <>
          <PartnerSkillsSection userId={user.id} />
          <PartnerAreasSection userId={user.id} />
          {/* And what their own share link opens: their story, their videos, their work (owner, 2027-01-01). */}
          <PartnerShowcaseSection />
        </>
      )}
      {/* A specialist says what work they can do (owner, 2026-12-17). Every category, Home & Field and Digital
          alike: a specialist has no partner kind to narrow it by (owner, 2026-12-29). It is asked while the
          profile is being completed and stays editable afterwards (owner, 2026-12-31): the work a specialist can
          do changes, and before this it could only be set once. A specialist has no work areas of their own -- they
          go where their partner's orders are -- so "Where I work" is not theirs to answer. */}
      {user.role === UserRole.SPECIALIST && <PartnerSkillsSection userId={user.id} kind="ALL" title="Work I can do" />}

      {/* What the form does not hold: a partner's verified details, then the short list for every role. */}
      {user.role === UserRole.PARTNER && <PartnerVerifiedDetails user={user} />}
      <ProfileLockedNotes user={user} />
    </AuthDrawerShell>
  );
}
