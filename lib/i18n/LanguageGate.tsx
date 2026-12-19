'use client';

import { useLayoutEffect } from 'react';
import { savedLanguage, useLanguageStore } from '@/store/useLanguageStore';

/**
 * Puts this browser's saved language back on before the page is painted.
 *
 * The page is prerendered in English, so the first render has to be English too or React would find the HTML it
 * was given and the HTML it built disagreeing. `useLayoutEffect` runs after that first render but **before the
 * browser paints**, so a Bangla reader never sees a flash of English. It renders nothing.
 */
export function LanguageGate() {
  useLayoutEffect(() => {
    const saved = savedLanguage();
    if (saved && saved !== useLanguageStore.getState().language) useLanguageStore.getState().setLanguage(saved);
    else document.documentElement.lang = useLanguageStore.getState().language;
  }, []);
  return null;
}
