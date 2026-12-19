'use client';

import { formatCountdown, OTP_LENGTH } from '@/lib/otp-errors';
import { useT } from '@/lib/i18n';
import { OtpCodeBoxes } from './OtpCodeBoxes';

/** Everything the OTP row needs. */
export interface OtpControls {
  value: string;
  onChange: (value: string) => void;
  /** Boxes accept input only after a code was sent to this number. */
  canEnter: boolean;
  isSending: boolean;
  isVerifying: boolean;
  /** Until another code may be requested (the resend wait). */
  secondsLeft: number;
  /** How long the code that was sent still works (its real expiry from the server). */
  codeSecondsLeft?: number;
  /** The code that was sent has run out: a new one is needed. */
  isCodeExpired?: boolean;
  onSend: () => void;
  /** Runs only when the user presses Verify (or Enter); typing the code never submits it. */
  onVerify: () => void;
}

interface OtpVerifyRowProps {
  otp: OtpControls;
  /** The phone number is valid enough to request a code for it. */
  isPhoneValid: boolean;
}

const primaryButtonClass =
  'cursor-pointer whitespace-nowrap min-w-[140px] rounded-[12px] bg-primary px-[28px] py-[8px] text-[20px] font-semibold tracking-[-0.4px] text-white transition-opacity hover:bg-primary/90 disabled:cursor-not-allowed disabled:bg-primary/50';

/* Six code boxes, countdown and the Send OTP -> Verify button of the Figma login panel. */
export function OtpVerifyRow({ otp, isPhoneValid }: OtpVerifyRowProps) {
  const t = useT();
  const isCodeSent = otp.canEnter;
  const canSendOtp = isPhoneValid && !otp.isSending && otp.secondsLeft === 0;
  const canVerify = otp.value.length === OTP_LENGTH && !otp.isVerifying;
  // One clock only (owner, 2026-12-07): the code works 3 minutes and a new one may be asked for after 3 minutes, so the
  // Resend link's countdown is the only one shown. Nothing beside Verify, not even "expired" (it broke the row): the
  // Resend link turning active says a new code is needed, and Verify with an old code gets the server's error.

  return (
    <div className="w-full space-y-[12px]">
      {/* On a phone the timer + button no longer fit beside six boxes, so they wrap below. */}
      <div className="flex w-full flex-wrap items-center justify-between gap-x-[12px] gap-y-[12px]">
        <OtpCodeBoxes
          value={otp.value}
          onChange={otp.onChange}
          disabled={!otp.canEnter}
          onEnter={() => canVerify && otp.onVerify()}
        />
        <div className="ml-auto flex items-center gap-[12px]">
          {isCodeSent ? (
            <button type="button" onClick={otp.onVerify} disabled={!canVerify} className={primaryButtonClass}>
              {otp.isVerifying ? t('Verifying...') : t('Verify')}
            </button>
          ) : (
            <button type="button" onClick={otp.onSend} disabled={!canSendOtp} className={primaryButtonClass}>
              {otp.isSending ? t('Sending...') : t('Send OTP')}
            </button>
          )}
        </div>
      </div>

      {isCodeSent && (
        <button
          type="button"
          onClick={otp.onSend}
          disabled={!canSendOtp}
          className="cursor-pointer text-[14px] font-semibold text-primary hover:underline disabled:cursor-not-allowed disabled:text-muted disabled:no-underline"
        >
          {otp.isSending ? t('Sending...') : t('Resend OTP')}
          {otp.secondsLeft > 0 && ` ${t('in')} ${formatCountdown(otp.secondsLeft)}`}
        </button>
      )}

    </div>
  );
}
