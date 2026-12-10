/**
 * A small action inside a chat card (পৌঁছেছি, দাম ঠিক করুন, হ্যাঁ / না, টাকা পেয়েছি...): white, with the brand's
 * 1px gradient border, ink text — never a filled gradient (owner, 2026-12-10). The big commitments (অর্ডার কনফার্ম
 * করুন, Pay) keep their filled look.
 */
export const chatActionClass =
  'h-[40px] cursor-pointer rounded-[10px] border border-chip bg-white text-[14px] font-semibold text-ink transition-colors hover:bg-surface disabled:cursor-not-allowed disabled:text-faint';

/**
 * The one NOT chosen of a pair (হ্যাঁ / না): no fill either (owner, 2026-12-10) — a plain grey 1px border and muted
 * words, so only the chosen one carries the brand's gradient border.
 */
export const chatActionPlainClass =
  'h-[40px] cursor-pointer rounded-[10px] border border-line bg-white text-[14px] font-medium text-muted transition-colors hover:text-ink disabled:cursor-not-allowed';
