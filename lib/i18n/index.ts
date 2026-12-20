import bn from '@/messages/bn.json';
import { useLanguageStore, type Language } from '@/store/useLanguageStore';

/*
 * Two languages, one dictionary, no keys to invent.
 *
 * **The English sentence IS the key.** `t('Log out')` reads as the thing it shows, so a screen stays readable
 * without opening a second file, nothing breaks when a key is renamed, and a line nobody has translated yet falls
 * back to the English it already was. The alternative — `t('profile.logout')` everywhere — would have made 329
 * files unreadable and every missing key a blank space in front of a real client.
 *
 * **English costs nothing.** In English `t` is the identity function: no lookup, no dictionary walked, no network
 * call, no re-render beyond the one that switched. The Bangla dictionary is plain JSON bundled with the app
 * (it gzips to a few kilobytes), so switching is instant and works with no connection — no second request, no
 * spinner, no flash of the wrong language.
 *
 * The Bangla is written the way people actually speak it: Bangla spelling, but the English words everybody
 * already uses are kept as they are (owner, 2026-12-19) — "অর্ডার", "পেমেন্ট", "লগ আউট" — so anyone can read it,
 * schooled or not. No invented formal words nobody says out loud.
 */

const DICTIONARIES: Record<Language, Record<string, string>> = {
  en: {},
  bn: bn as Record<string, string>,
};

/** Translate one line. Outside React only — inside a component use `useT()`, so it follows a change of language. */
export function translate(text: string, language?: Language): string {
  const chosen = language ?? useLanguageStore.getState().language;
  if (chosen === 'en') return text;
  return DICTIONARIES[chosen][text] ?? text;
}

/**
 * The translator for a component. It changes identity only when the language does, so a component that uses it
 * re-renders on a switch and at no other time.
 */
export function useT(): (text: string) => string {
  const language = useLanguageStore((state) => state.language);
  return language === 'en' ? identity : (text: string) => DICTIONARIES.bn[text] ?? text;
}

const identity = (text: string) => text;

/** Pick the English or Bengali name from database content (falls back to English when Bengali is empty). */
export function localizedName(name: string, nameBn?: string | null, language?: Language): string {
  const chosen = language ?? useLanguageStore.getState().language;
  if (chosen === 'bn') return nameBn?.trim() || name;
  return name;
}

/** Reactive database-name picker for components: switches when the user toggles language. */
export function useLocalizedName(): (name: string, nameBn?: string | null) => string {
  const language = useLanguageStore((state) => state.language);
  return language === 'bn' ? pickBengali : pickEnglish;
}

const pickEnglish = (name: string) => name;
const pickBengali = (name: string, nameBn?: string | null) => nameBn?.trim() || name;

/** Every English line that has no Bangla yet. Used by the dictionary check, not by the app. */
export function missingTranslations(texts: string[]): string[] {
  return texts.filter((text) => !DICTIONARIES.bn[text]);
}
