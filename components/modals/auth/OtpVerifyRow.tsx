'use client';

import { formatCountdown, OTP_LENGTH } from '@/lib/otp-errors';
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
  'cursor-pointer whitespace-nowrap rounded-[12px] bg-primary px-[16px] py-[8px] text-[20px] font-semibold tracking-[-0.4px] text-white transition-opacity hover:bg-primary/90 disabled:cursor-not-allowed disabled:bg-primary/50';

/* Six code boxes, countdown and the Send OTP -> Verify button of the Figma login panel. */
export function OtpVerifyRow({ otp, isPhoneValid }: OtpVerifyRowProps) {
  const isCodeSent = otp.canEnter;
  const canSendOtp = isPhoneValid && !otp.isSending && otp.secondsLeft === 0;
  const canVerify = otp.value.length === OTP_LENGTH && !otp.isVerifying;
  // Two different clocks: the big one shows how long the sent code works (e.g. 3 minutes), the Resend link how long
  // until a new code may be asked for (e.g. 5 minutes). Before a code is out, the big one shows the resend wait.
  const codeSecondsLeft = otp.codeSecondsLeft ?? 0;
  const showsCodeExpiry = isCodeSent && codeSecondsLeft > 0;
  const isExpired = isCodeSent && Boolean(otp.isCodeExpired);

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
          <span
            className={`flex items-baseline gap-[6px] text-[18px] tracking-[-0.36px] ${isExpired ? 'text-[#d64545]' : 'text-muted'}`}
            title={showsCodeExpiry ? 'কোডের মেয়াদ' : isExpired ? undefined : 'আবার OTP চাওয়া যাবে'}
            aria-live="polite"
          >
            {showsCodeExpiry && <span className="text-[12px] font-medium">মেয়াদ</span>}
            {isExpired ? 'মেয়াদ শেষ' : formatCountdown(showsCodeExpiry ? codeSecondsLeft : otp.secondsLeft).replace(':', '.')}
          </span>
          {isCodeSent ? (
            <button type="button" onClick={otp.onVerify} disabled={!canVerify} className={primaryButtonClass}>
              {otp.isVerifying ? 'Verifying...' : 'Verify'}
            </button>
          ) : (
            <button type="button" onClick={otp.onSend} disabled={!canSendOtp} className={primaryButtonClass}>
              {otp.isSending ? 'Sending...' : 'Send OTP'}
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
          {otp.isSending ? 'Sending...' : 'Resend OTP'}
          {otp.secondsLeft > 0 && ` in ${formatCountdown(otp.secondsLeft)}`}
        </button>
      )}

    </div>
  );
}
