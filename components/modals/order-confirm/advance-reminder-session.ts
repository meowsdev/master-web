/*
 * The "would you like to pay now?" panel is shown once per visit (owner, 2026-12-17): it opens when the client
 * opens the site or the app with a running order that still owes something, and does not come back while they stay.
 * Reloading the page, or leaving the app and opening it again, is a new visit, so it asks once more.
 *
 * Kept in memory on purpose, not in storage: closing the tab is what forgets it.
 */

let hasAsked = false;

/** True while this visit has not asked yet. */
export function isReminderDue(): boolean {
  return !hasAsked;
}

/** The client has seen it this visit (paid, skipped or closed it): not again until they come back. */
export function markReminded(): void {
  hasAsked = true;
}
