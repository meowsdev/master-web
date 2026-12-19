'use client';

import { Toaster } from 'sonner';

/*
 * Every message the app pops up, in one place: just above the message box, centred on the screen, in the brand's
 * own colours (owner, 2026-12-19). It used to sit top-right in sonner's `richColors`, whose greens and reds are
 * not ours.
 *
 * The look is deliberately tight: one hairline, one small solid mark, two lines of type. The first attempt wore a
 * pale tinted circle behind the icon, a tinted border and a wide soft pill, and the owner read all three at once
 * as filler. A status colour is said once — by the mark — and everything else stays quiet.
 *
 * `unstyled` turns off sonner's own look (its padding, border and colours) and keeps everything else it does:
 * stacking, swiping away, and the slide in and out.
 */

/** Just clear of the chat's message box, so a message never lands on what someone is typing. */
const BOTTOM_OFFSET = 124;

/*
 * The status marks are drawn here rather than taken from Hugeicons, the one place in the app where that is true
 * (owner, 2026-12-19: "custom icons"). At 18px a library glyph in a tinted circle reads as decoration; a solid
 * disc with a white mark cut out of it reads as a state, and the four stay one family because they share this
 * circle, this stroke and this optical weight. The disc takes `currentColor`, so the kind's text colour paints it.
 */
const MARK_STROKE = { stroke: '#ffffff', strokeWidth: 1.7, strokeLinecap: 'round', strokeLinejoin: 'round' } as const;

function StatusMark({ glyph }: { glyph: 'check' | 'alert' | 'info' | 'cross' }) {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true">
      <circle cx="9" cy="9" r="9" fill="currentColor" />
      {glyph === 'check' && <path d="M5.3 9.2 7.7 11.6l5-5.2" {...MARK_STROKE} />}
      {glyph === 'cross' && <path d="M6.2 6.2l5.6 5.6M11.8 6.2l-5.6 5.6" {...MARK_STROKE} />}
      {glyph === 'alert' && (
        <>
          <path d="M9 4.6v5" {...MARK_STROKE} />
          <circle cx="9" cy="12.7" r="0.95" fill="#ffffff" />
        </>
      )}
      {glyph === 'info' && (
        <>
          <circle cx="9" cy="5.3" r="0.95" fill="#ffffff" />
          <path d="M9 8.4v5" {...MARK_STROKE} />
        </>
      )}
    </svg>
  );
}

/** The ring turns; the arc shows which way. Same 18px circle as the four marks, so nothing jumps when it settles. */
function LoadingMark() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true" className="animate-spin">
      <circle cx="9" cy="9" r="7.6" stroke="currentColor" strokeOpacity="0.25" strokeWidth="1.8" />
      <path d="M16.6 9A7.6 7.6 0 0 0 9 1.4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

function CloseMark() {
  return (
    <svg width="11" height="11" viewBox="0 0 11 11" fill="none" aria-hidden="true">
      <path d="M2.4 2.4l6.2 6.2M8.6 2.4l-6.2 6.2" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

/*
 * One class string per kind, written out in full: Tailwind reads these names from the source text, so a name
 * glued together at runtime would never be generated. Only the mark is coloured — the panel itself never is.
 */
const TONES = {
  /** A plain `toast(...)` carries no state (a chat message, a note): no mark at all, so none is coloured. */
  default: '',
  success: '[&_[data-icon]]:text-primary',
  error: '[&_[data-icon]]:text-danger',
  warning: '[&_[data-icon]]:text-warning',
  info: '[&_[data-icon]]:text-brand-blue',
  loading: '[&_[data-icon]]:text-muted',
} as const;

const TOAST_CLASS = [
  'group relative flex w-full items-start gap-[10px] rounded-[12px] border border-line bg-white',
  'py-[12px] pl-[14px] pr-[36px]',
  // Two shadows, not one blur: a hairline of contact under the panel, and a wide soft one that lifts it.
  'shadow-[0_1px_2px_rgba(32,41,57,0.05),0_12px_28px_-10px_rgba(32,41,57,0.22)]',
].join(' ');

export function BrandToaster() {
  return (
    <Toaster
      position="bottom-center"
      offset={BOTTOM_OFFSET}
      mobileOffset={{ bottom: 96, left: 16, right: 16 }}
      // One font for everything, and narrow enough that a short line does not sit in a wide empty pill.
      className="font-sans"
      style={{ '--width': '344px' } as React.CSSProperties}
      icons={{
        success: <StatusMark glyph="check" />,
        error: <StatusMark glyph="cross" />,
        warning: <StatusMark glyph="alert" />,
        info: <StatusMark glyph="info" />,
        loading: <LoadingMark />,
        close: <CloseMark />,
      }}
      closeButton
      toastOptions={{
        unstyled: true,
        classNames: {
          toast: TOAST_CLASS,
          // `empty:hidden`: a plain toast has no mark, and an empty box would leave a hole where one would be.
          icon: 'mt-[1px] flex size-[18px] shrink-0 items-center justify-center empty:hidden',
          content: 'flex min-w-0 flex-1 flex-col gap-[2px]',
          title: 'text-[14px] font-medium leading-[20px] tracking-[-0.1px] text-ink',
          description: 'text-[13px] font-normal leading-[18px] text-muted',
          ...TONES,
          // Quiet until it is wanted: no circle, no fill, only the mark darkening under the pointer.
          closeButton:
            'absolute right-[10px] top-[12px] flex size-[18px] cursor-pointer items-center justify-center rounded-[4px] border-0 bg-transparent p-0 text-faint transition-colors hover:text-ink',
          actionButton:
            'btn-warm h-[30px] shrink-0 cursor-pointer rounded-[8px] px-[12px] text-[13px] font-semibold',
          cancelButton:
            'h-[30px] shrink-0 cursor-pointer rounded-[8px] border border-chip bg-white px-[12px] text-[13px] font-semibold text-ink',
        },
      }}
    />
  );
}
