'use client';

import React, { useState } from 'react';
import { Lock } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { authService, formatPhoneNumber } from '@/services/auth.service';
import { useAuthStore } from '@/store/useAuthStore';
import { User, UserRole } from '@/types/auth.types';
import { OTP_EXPIRY_STORAGE_PREFIX, useOtpCooldown } from '@/hooks/useOtpCooldown';
import { parseOtpError } from '@/lib/otp-errors';
import { getPostAuthRedirectPath } from '@/lib/safe-redirect';
import { AuthDrawerShell, AuthPrimaryButton, authLinkClass } from '@/components/modals/auth/AuthDrawerShell';
import { AuthField } from '@/components/modals/auth/AuthField';
import { PhoneNumberField } from '@/components/modals/auth/PhoneNumberField';
import { CompanyLogoAvatar } from '@/components/modals/auth/CompanyLogoAvatar';
import { CreateAccountForm, ProfileDraft } from '@/components/modals/auth/CreateAccountForm';
import { LoginOtpForm } from '@/components/modals/auth/LoginOtpForm';
import { AvatarPicker } from '@/components/modals/auth/AvatarPicker';
import { AuthAvatarRow } from '@/components/modals/auth/AuthAvatarRow';
import { useT } from '@/lib/i18n';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialMode?: 'LOGIN' | 'REGISTER';
  isDarkMode: boolean;
}

const getApiErrorMessage = (err: unknown, fallback: string): string => {
  const message = (err as { response?: { data?: { message?: string | string[] } } })?.response?.data?.message;
  if (!message) return fallback;
  return Array.isArray(message) ? message[0] : message;
};

/*
 * The drawer lives in its own component so every open starts from a clean
 * slate: no phone number, OTP state or profile left behind by whoever used the
 * panel before (a previous user must never be visible to the next one).
 */
export function AuthModal({ isOpen, onClose }: AuthModalProps) {
  if (!isOpen) return null;
  return <AuthDrawer onClose={onClose} />;
}

function AuthDrawer({ onClose }: { onClose: () => void }) {
  const t = useT();
  const router = useRouter();
  const { setAuth, setRole, setUser } = useAuthStore();
  // Set right after OTP for a number with no profile yet: the optional "Edit Account" step.
  const [profileUser, setProfileUser] = useState<User | null>(null);
  const isProfileStep = profileUser !== null;
  const [isTechLogin, setIsTechLogin] = useState(false);
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);

  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [techPassword, setTechPassword] = useState('');

  const [isOtpSent, setIsOtpSent] = useState(false);
  const [isSendingOtp, setIsSendingOtp] = useState(false);
  const [isVerifyingOtp, setIsVerifyingOtp] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isTechLoggingIn, setIsTechLoggingIn] = useState(false);
  const otpCooldown = useOtpCooldown(formatPhoneNumber(phone));
  // The sent code's own clock (e.g. 3 minutes), apart from the resend wait (e.g. 5 minutes).
  const codeExpiry = useOtpCooldown(formatPhoneNumber(phone), OTP_EXPIRY_STORAGE_PREFIX);
  const [hasCodeClock, setHasCodeClock] = useState(false);

  // After a finished login/sign-up: close the panel and go back to the page the
  // visitor came from (`?next=`), or home.
  const finishAndRedirect = () => {
    onClose();
    router.replace(getPostAuthRedirectPath());
  };

  // Changing the number invalidates any code sent to the previous one.
  const handlePhoneChange = (value: string) => {
    setPhone(value);
    setOtp('');
    setIsOtpSent(false);
    setHasCodeClock(false);
  };

  const requestOtp = async () => {
    if (isSendingOtp) return;
    if (!phone.trim()) {
      toast.error(t('Please enter a valid mobile number'));
      return;
    }
    setIsSendingOtp(true);
    try {
      const res = await authService.requestOtp({ phoneNumber: phone });
      otpCooldown.startCooldown(res.retryAfterSeconds);
      if (res.expiresInSeconds) {
        codeExpiry.startCooldown(res.expiresInSeconds);
        setHasCodeClock(true);
      }
      toast.success(res.message || t('OTP sent successfully!'));
      setIsOtpSent(true);
    } catch (err: unknown) {
      const parsed = parseOtpError(err);
      // Resync the countdown to the server's truth (e.g. after a page refresh).
      if (parsed.kind === 'COOLDOWN' && parsed.retryAfterSeconds !== undefined) {
        otpCooldown.startCooldown(parsed.retryAfterSeconds);
        setIsOtpSent(true);
      }
      toast.error(parsed.message);
    } finally {
      setIsSendingOtp(false);
    }
  };

  // Verify only on the Verify press, never while typing. The backend sets the
  // httpOnly session cookies (1-year refresh), so a returning browser never sees this panel again.
  const verifyOtpCode = async (code: string) => {
    if (isVerifyingOtp) return;
    setIsVerifyingOtp(true);
    try {
      const res = await authService.verifyOtp({ phoneNumber: phone, code });
      // The verified number alone is a full identity: log in right away.
      setAuth(res.user);
      setRole(res.user.role);
      setPhone(res.user.mobileNumber);

      const hasProfile = Boolean(res.user.name && res.user.username);
      if (hasProfile) {
        toast.success(`${t('Welcome')}, ${res.user.name}!`);
        finishAndRedirect();
        return;
      }
      // First visit: offer the profile form, but it is optional and can be closed.
      setProfileUser(res.user);
      toast.success(t('Logged in. You can fill in your profile if you like.'));
    } catch (err: unknown) {
      toast.error(parseOtpError(err).message);
    } finally {
      setIsVerifyingOtp(false);
    }
  };

  // Profile step (validated by the backend: unique username, real district/upazila pair)
  const handleSave = async (profile: ProfileDraft) => {
    if (!profileUser) return;
    setIsSaving(true);
    try {
      const updatedUser = await authService.completeProfile({
        ...profile,
        profilePhoto: photoUrl ?? undefined,
        // A role is only chosen when the account is first created.
        ...(profileUser.name ? {} : { role: UserRole.CLIENT }),
      });
      setUser(updatedUser);
      toast.success(t('Profile saved!'));
      finishAndRedirect();
    } catch (err: unknown) {
      toast.error(getApiErrorMessage(err, t('Failed to complete profile')));
    } finally {
      setIsSaving(false);
    }
  };

  const handleSpecialistLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsTechLoggingIn(true);
    try {
      const res = await authService.specialistLogin({ phoneNumber: phone, password: techPassword });
      setAuth(res.user, res.accessToken, res.refreshToken);
      setRole(UserRole.SPECIALIST);
      toast.success(`${t('Specialist logged in')}: ${res.user.name || res.user.mobileNumber}`);
      finishAndRedirect();
    } catch (err: unknown) {
      toast.error(getApiErrorMessage(err, t('Invalid specialist credentials')));
    } finally {
      setIsTechLoggingIn(false);
    }
  };

  const title = isProfileStep ? t('Edit Account') : isTechLogin ? t('Specialist Login') : t('Login');

  return (
    // The profile step is optional: closing it keeps the phone-number login.
    <AuthDrawerShell
      title={title}
      onClose={isProfileStep ? finishAndRedirect : onClose}
      avatar={
        <AuthAvatarRow>
          {isProfileStep ? <AvatarPicker photoUrl={photoUrl} onChange={setPhotoUrl} /> : <CompanyLogoAvatar />}
        </AuthAvatarRow>
      }
    >
      {isProfileStep ? (
        <CreateAccountForm
          phone={phone}
          initialValues={{
            fullName: profileUser.name ?? '',
            username: profileUser.username ?? '',
            districtId: profileUser.districtId ?? null,
            upazilaId: profileUser.upazilaId ?? null,
          }}
          hasExtraChanges={photoUrl !== null}
          isSaving={isSaving}
          onSave={(profile) => void handleSave(profile)}
        />
      ) : isTechLogin ? (
        <form onSubmit={handleSpecialistLogin} className="flex w-full flex-col items-center gap-[48px]">
          <PhoneNumberField value={phone} onChange={setPhone} />
          <div className="w-full space-y-[8px]">
            <AuthField
              icon={Lock}
              type="password"
              value={techPassword}
              onChange={(e) => setTechPassword(e.target.value)}
              placeholder={t('Password')}
              required
            />
          </div>
          <AuthPrimaryButton disabled={isTechLoggingIn}>
            {isTechLoggingIn ? t('Logging in...') : t('Login as Specialist')}
          </AuthPrimaryButton>
          <button type="button" onClick={() => setIsTechLogin(false)} className={authLinkClass}>
            ← {t('Back to Phone OTP Login')}
          </button>
        </form>
      ) : (
        <LoginOtpForm
          phone={phone}
          onPhoneChange={handlePhoneChange}
          onSpecialistLogin={() => setIsTechLogin(true)}
          otp={{
            value: otp,
            onChange: setOtp,
            canEnter: isOtpSent || otpCooldown.isCoolingDown,
            isSending: isSendingOtp,
            isVerifying: isVerifyingOtp,
            secondsLeft: otpCooldown.secondsLeft,
            codeSecondsLeft: codeExpiry.secondsLeft,
            isCodeExpired: hasCodeClock && !codeExpiry.isCoolingDown,
            onSend: () => void requestOtp(),
            onVerify: () => void verifyOtpCode(otp),
          }}
        />
      )}
    </AuthDrawerShell>
  );
}
