'use client';

import Image from 'next/image';
import { ReactNode } from 'react';

/** An uploaded picture, or a plain emoji an admin typed: only one of them is a URL. */
const isPictureUrl = (value: string) => /^(https?:)?\/\/|^\//.test(value);

/**
 * A category's own mark, for the chip it sits on (`ChipRow` gives it a 24px
 * circle). What the admin uploaded in Settings > Categories, nothing else.
 *
 * Nothing uploaded means **no mark at all**, not a stand-in icon and not an
 * empty circle (the owner's rule): that chip is its name alone, which is how
 * every chip read before. `undefined` is what tells `ChipRow` to leave the
 * circle out.
 */
export function categoryChipIcon(source?: string | null): ReactNode | undefined {
  if (!source) return undefined;
  if (!isPictureUrl(source)) return source;
  return <Image src={source} alt="" width={24} height={24} unoptimized className="size-full object-cover" />;
}
