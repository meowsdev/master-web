import { useEffect, useState } from 'react';
import type { Broadcast } from '@/services/broadcast.service';

/** The two things an admin can send (owner, 2026-12-10): a notification (the bell) or a Support-chat message. */
export const CHANNELS = [
  { id: 'NOTIFICATION', label: 'Notification' },
  { id: 'MESSAGE', label: 'Message' },
] as const;
export const ROLES = [
  { id: 'CLIENT', label: 'Clients' },
  { id: 'PARTNER', label: 'Partners' },
  { id: 'SPECIALIST', label: 'Specialists' },
  { id: 'COUNSELOR', label: 'Counselors' },
  { id: 'STAFF', label: 'Office staff' },
  { id: 'ALL', label: 'All members' },
  { id: 'EVERYONE', label: 'Everyone (staff too)' },
] as const;
export const VERIFICATIONS = [
  { id: 'ALL', label: 'Anyone' },
  { id: 'VERIFIED', label: 'Verified' },
  { id: 'UNVERIFIED', label: 'Not verified' },
] as const;
/**
 * How reachable they are right now (owner, 2026-12-19). Two different questions, one row, because the admin is
 * asking one thing: can I reach this person in the app, or do I have to text them?
 */
export const PRESENCES = [
  { id: 'ALL', label: 'Anytime' },
  { id: 'ONLINE', label: 'Online now' },
  { id: 'OFFLINE', label: 'Offline' },
  { id: 'LOGGED_IN', label: 'Logged in' },
  { id: 'LOGGED_OUT', label: 'Logged out' },
] as const;
export const PRESENCE_NOTE: Record<string, string> = {
  ONLINE: 'Their app is open with data right now, so a notification arrives at once.',
  OFFLINE: 'No open app right now. It waits for them, unread.',
  LOGGED_IN: 'Still signed in on at least one device.',
  LOGGED_OUT: 'Signed out or the session ended. Nothing in the app reaches them: send an SMS.',
};
export const PICKS = [
  { id: 'ALL', label: 'To everyone' },
  { id: 'TOP', label: 'The top few' },
  { id: 'SELECTED', label: 'Pick by hand' },
] as const;
export const WHEN = [
  { id: 'NOW', label: 'Now' },
  { id: 'LATER', label: 'At a set time' },
] as const;
export const TOP_PRESETS = [5, 7, 10];
export const MAX_TITLE = 160;
export const MAX_MESSAGE = 2000;

export const ROLE_WORD: Record<string, string> = {
  CLIENT: 'Client',
  PARTNER: 'Partner',
  SPECIALIST: 'Specialist',
  COUNSELOR: 'Counselor',
  ADMIN: 'Admin',
  MANAGER: 'Manager',
  SUPPORT: 'Support',
  HR: 'HR',
  STAFF: 'Office staff',
  ALL: 'All members',
  EVERYONE: 'Everyone',
};
export const STATUS: Record<Broadcast['status'], { text: string; className: string }> = {
  SCHEDULED: { text: 'Scheduled', className: 'text-[#b7791f]' },
  SENDING: { text: 'Sending', className: 'text-primary' },
  SENT: { text: 'Sent', className: 'text-primary' },
  CANCELLED: { text: 'Cancelled', className: 'text-muted' },
  FAILED: { text: 'Failed', className: 'text-[#d64545]' },
};

/** The three reading levels of CLAUDE.md, written once so every part of the panel uses the same ones. */
export const stepLabelClass = 'text-[13px] font-semibold uppercase tracking-[0.5px] text-muted';
export const leadClass = 'text-[15px] font-semibold leading-snug tracking-[-0.2px] text-ink';
export const bodyClass = 'text-[13px] font-normal leading-relaxed text-muted';

export const dateTime = (iso: string) => new Date(iso).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
/** "2026-12-05T14:30" for a datetime-local input, in the admin's own time. */
export const toLocalInput = (date: Date) => new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
export const apiError = (error: unknown, fallback: string) => {
  const message = (error as { response?: { data?: { message?: string | string[] } } })?.response?.data?.message;
  return (Array.isArray(message) ? message[0] : message) || fallback;
};

/** The search box waits a moment after typing before asking the server. */
export function useDebounced<T>(value: T, ms = 300): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), ms);
    return () => clearTimeout(timer);
  }, [value, ms]);
  return debounced;
}
