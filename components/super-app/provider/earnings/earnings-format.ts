import { ProviderLevel } from '@/types/provider-earnings.types';

/**
 * A level's full name, wherever it stands alone (profiles, the Level page, the admin's member details).
 * LEVEL_0 is everyone's start: it reads "নতুন প্রোভাইডার", never "Level 0", so a new provider makes a good impression.
 */
export const LEVEL_LABEL: Record<ProviderLevel, string> = {
  LEVEL_0: 'নতুন প্রোভাইডার',
  LEVEL_1: 'লেভেল ১ প্রোভাইডার',
  LEVEL_2: 'লেভেল ২ প্রোভাইডার',
  TOP_RATED: 'টপ রেটেড প্রোভাইডার',
};

/** The same, short, where space is tight or "প্রোভাইডার" is already clear: filter chips, the level steps, a select. */
export const LEVEL_SHORT_LABEL: Record<ProviderLevel, string> = {
  LEVEL_0: 'নতুন',
  LEVEL_1: 'লেভেল ১',
  LEVEL_2: 'লেভেল ২',
  TOP_RATED: 'টপ রেটেড',
};

/** Days the success score and response rate look back (REVIEW_WINDOW_DAYS in the backend's level-rules.ts). */
export const LEVEL_REVIEW_WINDOW_DAYS = 60;

/** A number for Bangla text, in English digits (CLAUDE.md), e.g. 4.5 → "4.5". */
export const bnNumber = (value: number, maximumFractionDigits = 0) => value.toLocaleString('bn-BD-u-nu-latn', { maximumFractionDigits });

/** "YYYY-MM" → "নভেম্বর ২০২৬". */
export const bnMonth = (month: string) => {
  const [year, monthNumber] = month.split('-').map(Number);
  return new Date(year, monthNumber - 1, 1).toLocaleDateString('bn-BD-u-nu-latn', { month: 'long', year: 'numeric' });
};

/** "২৪ নভেম্বর, ২০২৬". */
export const bnDate = (iso: string) => new Date(iso).toLocaleDateString('bn-BD-u-nu-latn', { day: 'numeric', month: 'long', year: 'numeric' });
