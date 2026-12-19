'use client';

import { ReactNode, useState } from 'react';
import { useT } from '@/lib/i18n';
import { HugeiconsIcon } from '@hugeicons/react';
import { CallIcon } from '@hugeicons/core-free-icons';

interface PhoneNumberFieldProps {
  /** Full number (+8801711223344) or '' while empty, or a partial +880… while being typed. */
  value: string;
  onChange: (value: string) => void;
  readOnly?: boolean;
  trailing?: ReactNode;
}

/** Bangladesh only: the 11 digits a person writes, 01XXXXXXXXX. */
const LOCAL_LENGTH = 11;

/** The 11-digit local form (01…) of a stored number (+8801…, 8801…, 01…). */
function toLocal(value: string): string {
  const digits = (value ?? '').replace(/\D/g, '');
  if (digits.startsWith('880')) return digits.slice(2, 2 + LOCAL_LENGTH);
  return digits.slice(0, LOCAL_LENGTH);
}

/**
 * What the field hands up: +88 and the digits once they start with 0, else '' (owner, 2026-12-07: the 0 must be typed,
 * so 1711… without it is never a number). Callers check it with isValidPhoneNumber, which is true only for all 11 digits.
 */
function toValue(local: string): string {
  return local.startsWith('0') ? `+88${local}` : '';
}

/*
 * The phone number field: a fixed +88 and the 11 digits written with the leading 0 (017…, 018…). Bangladesh only.
 * The value handed up stays the full +8801… form the OTP and other endpoints expect.
 */
export function PhoneNumberField({ value, onChange, readOnly, trailing }: PhoneNumberFieldProps) {
  const t = useT();
  const [local, setLocal] = useState(() => toLocal(value));
  const [seenValue, setSeenValue] = useState(value);

  // A number set from outside (cleared after a save, filled from the account) replaces what is typed.
  if (value !== seenValue) {
    setSeenValue(value);
    if (value !== toValue(local)) setLocal(toLocal(value));
  }

  const change = (raw: string) => {
    // A pasted +8801… / 8801… keeps its 01… part.
    const next = toLocal(raw);
    setLocal(next);
    onChange(toValue(next));
  };

  return (
    <div className="flex w-full items-center gap-[12px] sm:gap-[21px]">
      <div className="flex shrink-0 items-center gap-[8px] sm:gap-[12px]">
        <HugeiconsIcon icon={CallIcon} size={24} strokeWidth={1.5} className="shrink-0 text-ink" />
        <span className="border-b border-line pb-[8px] text-[16px] tracking-[-0.36px] text-muted sm:text-[18px]">+88</span>
      </div>
      <div className="flex flex-1 items-center justify-between gap-[8px] border-b border-line pb-[8px] transition-colors focus-within:border-primary">
        <input
          type="tel"
          inputMode="numeric"
          autoComplete="tel-national"
          value={local}
          onChange={(event) => change(event.target.value)}
          readOnly={readOnly}
          placeholder="01XXXXXXXXX"
          aria-label={t('Mobile number (11 digits, starts with 0)')}
          className="w-full min-w-0 bg-transparent text-[16px] tracking-[-0.36px] text-ink outline-none placeholder:text-muted sm:text-[18px]"
        />
        {trailing}
      </div>
    </div>
  );
}
