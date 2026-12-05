/*
 * The browser tab title's count, e.g. "(3) supeer.app": everything waiting for this person, added up from several
 * sources (new orders waiting for a provider, unread chat messages). Each source sets its own number; the title
 * shows their total, so the sources never overwrite each other.
 */
const counts = new Map<string, number>();
let baseTitle: string | null = null;

export function setTabTitleCount(source: string, count: number) {
  if (typeof document === 'undefined') return;
  if (baseTitle === null) baseTitle = document.title.replace(/^\(\d+\) /, '');
  if (count > 0) counts.set(source, count);
  else counts.delete(source);
  const total = [...counts.values()].reduce((sum, value) => sum + value, 0);
  document.title = total > 0 ? `(${total}) ${baseTitle}` : baseTitle;
}
