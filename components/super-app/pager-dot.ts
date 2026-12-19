/*
 * The dots that say which page or story one is on: the landing's column down the right edge, and the client
 * stories in the Company Info drawer. Written once so the two never drift apart.
 *
 * The one you are on wears the pink → red gradient (owner, 2026-12-19). It is the one place a dot carries a
 * gradient rather than the solid brand green of CLAUDE.md's "badges, dots and progress bars": a pager dot is
 * pressed to move, so it behaves like an action, and red tells it apart from the green that marks what is done.
 * `btn-warm` brings a 6px drop shadow with it, which under a 6px dot is a red smudge, so the filter is dropped.
 */
export const PAGER_DOT_ACTIVE = 'btn-warm';
export const PAGER_DOT_ACTIVE_STYLE = { filter: 'none' } as const;

/** The dots you are not on: quiet grey, darkening when the pointer is over a one you can press. */
export const PAGER_DOT_IDLE = 'bg-muted/40';
export const PAGER_DOT_IDLE_HOVER = 'bg-muted/40 hover:bg-muted';
