/**
 * Work time is typed and shown in hours (1, 1.5, 2 …) but stored in minutes (`durationMin`), so the database and
 * every API keep their minutes.
 */

/** Up to 2 digits of hours and 2 decimals, as typed ("", "3", "1.", "1.5"). */
export const sanitizeHoursInput = (text: string) => {
  const cleaned = text.replace(/[^\d.]/g, '');
  const [whole = '', ...rest] = cleaned.split('.');
  return rest.length === 0 ? whole.slice(0, 2) : `${whole.slice(0, 2)}.${rest.join('').slice(0, 2)}`;
};

/** Typed hours as minutes, or null while empty or zero. */
export const hoursTextToMinutes = (text: string): number | null => {
  const hours = Number(text);
  if (text.trim() === '' || !Number.isFinite(hours) || hours <= 0) return null;
  return Math.round(hours * 60);
};

/** Stored minutes as the hours text for an input (90 → "1.5"); empty when unknown. */
export const minutesToHoursText = (minutes: number | null | undefined) =>
  minutes ? String(Math.round((minutes / 60) * 100) / 100) : '';

/** A moment as Dhaka clock time, e.g. "3 Jun, 01:00 pm" (with the day) or "01:00 pm". */
export const formatDhakaTime = (iso: string, withDay = true) =>
  new Date(iso).toLocaleString('en-GB', {
    timeZone: 'Asia/Dhaka',
    ...(withDay ? { day: 'numeric', month: 'short' } : {}),
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });

/** Minutes in words, e.g. 150 → "2 ঘণ্টা 30 মিনিট", 45 → "45 মিনিট". */
export const formatDuration = (minutes: number) => {
  const total = Math.max(0, Math.round(minutes));
  const hours = Math.floor(total / 60);
  const rest = total % 60;
  if (hours === 0) return `${rest} মিনিট`;
  return rest === 0 ? `${hours} ঘণ্টা` : `${hours} ঘণ্টা ${rest} মিনিট`;
};
