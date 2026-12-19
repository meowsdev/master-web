'use client';

import { HugeiconsIcon } from '@hugeicons/react';
import { TranslateIcon } from '@hugeicons/core-free-icons';
import { railIconClass } from './RailIconButton';
import { useLanguageStore } from '@/store/useLanguageStore';
import { useT } from '@/lib/i18n';

/*
 * The language switch: English ⇄ Bangla, in one tap (owner, 2026-12-19).
 *
 * No dropdown, because two choices do not need a list: the button simply shows the language the app is in now,
 * and tapping it moves to the other one. The small tag under the icon ("EN" / "বাং") is what makes it readable
 * without opening anything — an icon alone would never say which of the two you are in.
 *
 * Deliberately the same round button as Edit and the sound bell beside it (`railIconClass`), so the column in the
 * profile panel stays one family.
 */
export function LanguageToggleButton() {
  const language = useLanguageStore((state) => state.language);
  const toggle = useLanguageStore((state) => state.toggle);
  const t = useT();
  const isBangla = language === 'bn';

  return (
    <button
      type="button"
      onClick={toggle}
      title={isBangla ? t('Read in English') : t('Read in Bangla')}
      aria-label={isBangla ? t('Read in English') : t('Read in Bangla')}
      className={`${railIconClass(isBangla)} flex-col gap-0`}
    >
      <HugeiconsIcon icon={TranslateIcon} size={17} strokeWidth={isBangla ? 2 : 1.7} />
      <span className="text-[8px] font-bold leading-none tracking-[0.2px]">{isBangla ? 'বাং' : 'EN'}</span>
    </button>
  );
}
