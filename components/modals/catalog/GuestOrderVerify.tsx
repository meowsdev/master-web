'use client';

import { useState } from 'react';
import { UserIcon } from '@hugeicons/core-free-icons';
import { isValidPhoneNumber } from 'react-phone-number-input/mobile';
import { toast } from 'sonner';
import { FormPart } from '@/components/modals/place-order/FormPart';
import { OrderField, fieldControlClass } from '@/components/modals/place-order/OrderField';
import { PhoneNumberField } from '@/components/modals/auth/PhoneNumberField';
import { OtpVerifyRow } from '@/components/modals/auth/OtpVerifyRow';
import { OTP_EXPIRY_STORAGE_PREFIX, useOtpCooldown } from '@/hooks/useOtpCooldown';
import { parseOtpError } from '@/lib/otp-errors';
import { authService, formatPhoneNumber } from '@/services/auth.service';
import { useAuthStore } from '@/store/useAuthStore';
import { UserRole } from '@/types/auth.types';

interface GuestOrderVerifyProps {
  /** The rest of the form is filled in, so the order can be placed the moment the number is verified. */
  isFormReady: boolean;
  /** What is still missing in the form, shown while it is not ready. */
  missingHint?: string;
  /** Places the order; runs right after the number is verified (the visitor is signed in by then). */
  onVerified: () => Promise<void>;
}

/**
 * A brand-new account must get a username along with its name (backend rule), so one is made up from the name
 * (or "user") and four random digits, and checked first. The client can change it later in their profile.
 * Returns null when no free username was found; the order does not depend on it.
 */
async function saveNewAccountName(fullName: string) {
  const base = fullName.toLowerCase().replace(/[^a-z0-9]+/g, '').slice(0, 12) || 'user';
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const username = `${base.length >= 3 ? base : `user${base}`}${Math.floor(1000 + Math.random() * 9000)}`.slice(0, 20);
    const availability = await authService.checkUsername(username);
    if (availability.available) return authService.completeProfile({ fullName, username, role: UserRole.CLIENT });
  }
  return null;
}

/*
 * The last part of an order form for a visitor who is not signed in (cart checkout and Custom request): their name
 * (optional), mobile number and OTP. Verify signs them in with the same OTP endpoints as the Login panel (a new number
 * gets a client account), saves the name if the account has none, and places the order straight away. Nothing is
 * placed before the number is verified.
 */
export function GuestOrderVerify({ isFormReady, missingHint, onVerified }: GuestOrderVerifyProps) {
  const setAuth = useAuthStore((state) => state.setAuth);
  const setRole = useAuthStore((state) => state.setRole);
  const setUser = useAuthStore((state) => state.setUser);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [isOtpSent, setIsOtpSent] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const cooldown = useOtpCooldown(formatPhoneNumber(phone));
  // The sent code's own clock (e.g. 3 minutes), apart from the resend wait (e.g. 5 minutes).
  const codeExpiry = useOtpCooldown(formatPhoneNumber(phone), OTP_EXPIRY_STORAGE_PREFIX);
  const [hasCodeClock, setHasCodeClock] = useState(false);
  const isPhoneValid = phone !== '' && isValidPhoneNumber(phone);

  // A code sent to one number is no use for another.
  const changePhone = (value: string) => {
    setPhone(value);
    setOtp('');
    setIsOtpSent(false);
    setHasCodeClock(false);
  };

  const sendOtp = async () => {
    if (isSending) return;
    setIsSending(true);
    try {
      const res = await authService.requestOtp({ phoneNumber: phone });
      cooldown.startCooldown(res.retryAfterSeconds);
      if (res.expiresInSeconds) {
        codeExpiry.startCooldown(res.expiresInSeconds);
        setHasCodeClock(true);
      }
      toast.success(res.message || 'OTP sent');
      setIsOtpSent(true);
    } catch (error) {
      const parsed = parseOtpError(error);
      if (parsed.kind === 'COOLDOWN' && parsed.retryAfterSeconds !== undefined) {
        cooldown.startCooldown(parsed.retryAfterSeconds);
        setIsOtpSent(true);
      }
      toast.error(parsed.message);
    } finally {
      setIsSending(false);
    }
  };

  const verifyAndPlace = async () => {
    if (isVerifying) return;
    if (!isFormReady) {
      toast.error(missingHint ? `Fill in the form first: ${missingHint}` : 'Fill in the form first');
      return;
    }
    setIsVerifying(true);
    let user;
    try {
      ({ user } = await authService.verifyOtp({ phoneNumber: phone, code: otp }));
    } catch (error) {
      toast.error(parseOtpError(error).message);
      setIsVerifying(false);
      return;
    }
    // Signed in now, exactly as the Login panel does it.
    setAuth(user);
    setRole(user.role);
    try {
      if (user.role !== UserRole.CLIENT) {
        toast.error('This number is not a client account. You are logged in; order with a client number.');
        return;
      }
      // Their name, only when the account has none yet; the order goes ahead even if this fails.
      const trimmedName = name.trim();
      if (trimmedName && !user.name) {
        await saveNewAccountName(trimmedName)
          .then((saved) => saved && setUser(saved))
          .catch(() => undefined);
      }
      await onVerified();
    } finally {
      setIsVerifying(false);
    }
  };

  return (
    <FormPart step={3} title="Your number" hint="Verify and the order is placed" isDone={false}>
      <p className="mt-[14px] text-[14px] font-semibold text-ink">Verify your mobile number to place the order</p>
      <p className="text-[12px] text-muted">An OTP goes to that number. Verify it and your account opens and the order is placed.</p>
      <OrderField icon={UserIcon}>
        <input value={name} onChange={(event) => setName(event.target.value)} maxLength={60} placeholder="Your name (optional)" className={fieldControlClass} />
      </OrderField>
      <div className="mt-[20px] flex flex-col gap-[20px]">
        <PhoneNumberField value={phone} onChange={changePhone} />
        <OtpVerifyRow
          isPhoneValid={isPhoneValid}
          otp={{
            value: otp,
            onChange: setOtp,
            canEnter: isOtpSent || cooldown.isCoolingDown,
            isSending,
            isVerifying,
            secondsLeft: cooldown.secondsLeft,
            codeSecondsLeft: codeExpiry.secondsLeft,
            isCodeExpired: hasCodeClock && !codeExpiry.isCoolingDown,
            onSend: () => void sendOtp(),
            onVerify: () => void verifyAndPlace(),
          }}
        />
      </div>
      {!isFormReady && missingHint && <p className="mt-[10px] text-[12px] font-medium text-muted">Still needed: {missingHint}</p>}
    </FormPart>
  );
}
