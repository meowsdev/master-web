'use client';

import Link from 'next/link';
import { House, SearchX, TriangleAlert } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { useT } from '@/lib/i18n';
import type { ReactNode } from 'react';

/*
 * A server component (app/not-found.tsx) cannot hand a component down to a client one, so the icon is named rather
 * than passed: `iconName`. A client page may still pass the icon itself.
 */
const ICONS = { search: SearchX, warning: TriangleAlert } as const;

interface StatusPageProps {
  icon?: LucideIcon;
  iconName?: keyof typeof ICONS;
  code?: string;
  title: string;
  description: string;
  /** Buttons / links rendered under the description. */
  actions?: ReactNode;
  /** Small muted line, e.g. the error reference id. */
  footnote?: string;
}

/*
 * A 1px yellow -> green -> blue ring with nothing inside it (owner, 2026-12-17): the card's own colour fills the
 * middle, the gradient only draws the line. Written here rather than with `border-chip bg-white`, whose shared rule
 * draws 1.5px. It is left on the buttons only: on a page that failed, the gradient marks the way out, nothing else.
 */
const gradientRing =
  'border border-transparent [background:linear-gradient(#ffffff,#ffffff)_padding-box,var(--gradient-primary)_border-box] dark:[background:linear-gradient(#202c33,#202c33)_padding-box,var(--gradient-primary)_border-box]';

/**
 * Shared full-screen status layout (404, error, ...) in the app's
 * WhatsApp-style tokens, so every fallback page looks identical.
 */
export default function StatusPage({
  icon,
  iconName = 'warning',
  code,
  title,
  description,
  actions,
  footnote,
}: StatusPageProps) {
  const t = useT();
  const Icon = icon ?? ICONS[iconName];
  return (
    <main className="flex h-screen w-screen items-center justify-center overflow-y-auto bg-surface px-4 dark:bg-[#0b141a]">
      <section
        role="alert"
        className="w-full max-w-md rounded-2xl bg-white p-8 text-center shadow-sm dark:bg-[#202c33]"
      >
        {/*
          A quiet grey disc, not the brand ring (owner, 2026-12-19): nothing here worked, and the gradient is for
          what to do. The only gradient left on the page is the button that takes them back.
        */}
        <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full border border-line bg-surface text-muted dark:border-[#313d45] dark:bg-[#0b141a]">
          <Icon className="h-8 w-8" aria-hidden />
        </div>
        {code && (
          <p className="mb-1 text-sm font-semibold tracking-widest text-danger">
            {code}
          </p>
        )}
        <h1 className="text-2xl font-semibold text-[#111b21] dark:text-[#F7F5F3]">
          {t(title)}
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-muted dark:text-[#697586]">
          {t(description)}
        </p>
        {actions && (
          <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
            {actions}
          </div>
        )}
        {footnote && (
          <p className="mt-5 text-xs text-muted dark:text-[#697586]">
            {footnote}
          </p>
        )}
      </section>
    </main>
  );
}

/** Try again: the same ring, no fill. */
export const primaryBtn =
  `inline-flex items-center justify-center gap-2 rounded-full px-5 py-2.5 text-sm font-medium text-[#111b21] transition focus:outline-none focus-visible:ring-2 focus-visible:ring-primary dark:text-[#F7F5F3] ${gradientRing}`;
/** Home: the plain outlined button it has always been, and the gradient ring when a pointer is on it. */
export const secondaryBtn =
  `inline-flex items-center justify-center gap-2 rounded-full border border-line px-5 py-2.5 text-sm font-medium text-[#111b21] transition hover:border-transparent hover:[background:linear-gradient(#ffffff,#ffffff)_padding-box,var(--gradient-primary)_border-box] focus:outline-none focus-visible:ring-2 focus-visible:ring-primary dark:border-[#313d45] dark:text-[#F7F5F3] dark:hover:[background:linear-gradient(#202c33,#202c33)_padding-box,var(--gradient-primary)_border-box]`;

/** The way back from a status page, in the reader's language (the 404 page itself stays a server component). */
export function StatusHomeLink({ label = 'Back to home', variant = 'primary' }: { label?: string; variant?: 'primary' | 'secondary' }) {
  const t = useT();
  return (
    <Link href="/" className={variant === 'secondary' ? secondaryBtn : primaryBtn}>
      <House className="h-4 w-4" aria-hidden /> {t(label)}
    </Link>
  );
}
