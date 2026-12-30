/**
 * True on a phone **or a tablet in portrait** (below Tailwind's `lg`, 1024px). There the rail, the list and the chat
 * already fill the width, so a 570px side panel opening by itself would cover the very thing that was just tapped
 * (owner, 2026-12-30). Panels the person opens themselves are unaffected.
 */
export const isNarrowScreen = () => typeof window !== 'undefined' && window.matchMedia('(max-width: 1023px)').matches;
