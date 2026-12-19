import { create } from 'zustand';

export type Language = 'en' | 'bn';

const STORAGE_KEY = 'supeer-language';

interface LanguageState {
  language: Language;
  setLanguage: (language: Language) => void;
  toggle: () => void;
}

/**
 * Which language the app is written in right now. English is the default and always will be: it is what every
 * string is written in, in the code (owner, 2026-12-19).
 *
 * A store rather than a React context, so the plain modules that raise toasts and build labels can ask the same
 * question as a component, with no provider between them.
 *
 * The choice is kept in this browser (`localStorage`), never on the server: it is a reader's preference, not an
 * account setting, so one person reading in Bangla on their phone does not change it on the office computer.
 */
export const useLanguageStore = create<LanguageState>((set, get) => ({
  // Always 'en' on the first render, which is what the prerendered HTML holds too; the browser's saved choice is
  // applied by `LanguageGate` before the page is painted, so there is no flash and no hydration mismatch.
  language: 'en',
  setLanguage: (language) => {
    set({ language });
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(STORAGE_KEY, language);
      } catch {
        // A private window with storage blocked: the app still works, the choice just does not outlive the tab.
      }
      document.documentElement.lang = language;
    }
  },
  toggle: () => get().setLanguage(get().language === 'en' ? 'bn' : 'en'),
}));

/** What this browser chose last time, or null if it never did. */
export function savedLanguage(): Language | null {
  if (typeof window === 'undefined') return null;
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    return saved === 'bn' || saved === 'en' ? saved : null;
  } catch {
    return null;
  }
}
