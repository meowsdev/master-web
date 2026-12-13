import { PartnerLevel } from '@/types/partner-earnings.types';

/**
 * A level's full name, wherever it stands alone (profiles, the Level page, the admin's member details).
<<<<<<< Updated upstream
 * LEVEL_0 is everyone's start: it reads "নতুন পার্টনার", never "Level 0", so a new partner makes a good impression.
 */
export const LEVEL_LABEL: Record<PartnerLevel, string> = {
  LEVEL_0: 'নতুন পার্টনার',
  LEVEL_1: 'লেভেল ১ পার্টনার',
  LEVEL_2: 'লেভেল ২ পার্টনার',
  TOP_RATED: 'টপ রেটেড পার্টনার',
};

/** The same, short, where space is tight or "পার্টনার" is already clear: filter chips, the level steps, a select. */
export const LEVEL_SHORT_LABEL: Record<PartnerLevel, string> = {
  LEVEL_0: 'নতুন',
  LEVEL_1: 'লেভেল ১',
  LEVEL_2: 'লেভেল ২',
  TOP_RATED: 'টপ রেটেড',
=======
 * LEVEL_0 is everyone's start: it reads "New partner", never "Level 0", so a new partner makes a good impression.
 */
export const LEVEL_LABEL: Record<PartnerLevel, string> = {
  LEVEL_0: 'New partner',
  LEVEL_1: 'Level 1 partner',
  LEVEL_2: 'Level 2 partner',
  TOP_RATED: 'Top rated partner',
};

/** The same, short, where space is tight or "partner" is already clear: filter chips, the level steps, a select. */
export const LEVEL_SHORT_LABEL: Record<PartnerLevel, string> = {
  LEVEL_0: 'New',
  LEVEL_1: 'Level 1',
  LEVEL_2: 'Level 2',
  TOP_RATED: 'Top rated',
>>>>>>> Stashed changes
};

/** Days the success score and response rate look back (REVIEW_WINDOW_DAYS in the backend's level-rules.ts). */
export const LEVEL_REVIEW_WINDOW_DAYS = 60;

<<<<<<< Updated upstream
/** A number for Bangla text, in English digits (CLAUDE.md), e.g. 4.5 → "4.5". */
export const bnNumber = (value: number, maximumFractionDigits = 0) => value.toLocaleString('bn-BD-u-nu-latn', { maximumFractionDigits });

/** "YYYY-MM" → "নভেম্বর ২০২৬". */
export const bnMonth = (month: string) => {
  const [year, monthNumber] = month.split('-').map(Number);
  return new Date(year, monthNumber - 1, 1).toLocaleDateString('bn-BD-u-nu-latn', { month: 'long', year: 'numeric' });
};

/** "২৪ নভেম্বর, ২০২৬". */
export const bnDate = (iso: string) => new Date(iso).toLocaleDateString('bn-BD-u-nu-latn', { day: 'numeric', month: 'long', year: 'numeric' });
=======
/** A number in English digits, e.g. 4.5 → "4.5". */
export const formatNumber = (value: number, maximumFractionDigits = 0) => value.toLocaleString('en-GB', { maximumFractionDigits });

/** "YYYY-MM" → "November 2026". */
export const formatMonthLabel = (month: string) => {
  const [year, monthNumber] = month.split('-').map(Number);
  return new Date(year, monthNumber - 1, 1).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });
};

/** "24 November 2026". */
export const formatLongDate = (iso: string) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
>>>>>>> Stashed changes
