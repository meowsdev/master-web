'use client';

import { useEffect, useRef, useState } from 'react';

/*
 * A number that counts up from zero the first time it comes on screen (owner, 2026-12-19).
 *
 * The text comes from an admin typing into a field, so it is not always a number: "15000", "1,500+", "৳2.5k",
 * "4.9", "24/7". Whatever is around the number is kept exactly as typed and only the number itself runs, so the
 * admin's own wording is never rewritten — if they typed no separator, none appears.
 */

const DURATION_MS = 2400;
/** Each number in a row starts a moment after the one before, so four of them do not tick in lockstep. */
export const COUNT_UP_STEP_MS = 90;

interface ParsedValue {
  prefix: string;
  target: number;
  suffix: string;
  /** "4.9" keeps its one decimal all the way up; "15000" never grows a decimal point. */
  decimals: number;
  /** "1,500" counts with separators; "1500" counts without. */
  grouped: boolean;
}

/** The first run of digits in the text, with whatever sits before and after it. Null: nothing to count. */
function parseValue(text: string): ParsedValue | null {
  const match = /^(\D*)(\d[\d,]*(?:\.\d+)?)([\s\S]*)$/.exec(text);
  if (!match) return null;
  const [, prefix, digits, suffix] = match;
  const target = Number(digits.replace(/,/g, ''));
  if (!Number.isFinite(target)) return null;
  return {
    prefix,
    target,
    suffix,
    decimals: digits.split('.')[1]?.length ?? 0,
    grouped: digits.includes(','),
  };
}

function render(value: number, { prefix, suffix, decimals, grouped }: ParsedValue) {
  const number = grouped
    ? value.toLocaleString('en-GB', { minimumFractionDigits: decimals, maximumFractionDigits: decimals })
    : value.toFixed(decimals);
  return `${prefix}${number}${suffix}`;
}

/** Fast away from zero, settling into the real number rather than stopping dead on it. */
const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);

const prefersStillness = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * Counts only once, and only once it is seen: these numbers sit far down a page nobody has scrolled yet, and a
 * count that finished before the visitor arrived was never shown to them.
 */
function useSeen(ref: React.RefObject<HTMLElement | null>) {
  // No IntersectionObserver (an old browser, a test): treat it as seen, so the number is never stuck at zero.
  const [isSeen, setIsSeen] = useState(() => typeof IntersectionObserver === 'undefined');
  useEffect(() => {
    const element = ref.current;
    if (!element || isSeen) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) setIsSeen(true);
      },
      { threshold: 0.4 },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [ref, isSeen]);
  return isSeen;
}

export function CountUp({
  value,
  className = '',
  delayMs = 0,
}: {
  /** Exactly what the admin typed. Anything without a number in it is shown as it is. */
  value: string;
  className?: string;
  delayMs?: number;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const isSeen = useSeen(ref);
  const parsed = parseValue(value);
  const [shown, setShown] = useState(() => (parsed ? render(0, parsed) : value));

  useEffect(() => {
    if (!parsed || !isSeen) return;
    // Someone who asked their system for less movement gets the finished number on the first frame instead of a
    // branch of its own, so there is one way the number is ever written.
    const isStill = prefersStillness();
    const duration = isStill ? 0 : DURATION_MS;
    const wait = isStill ? 0 : delayMs;

    let frame = 0;
    let startedAt = 0;
    const step = (now: number) => {
      if (!startedAt) startedAt = now;
      const elapsed = now - startedAt - wait;
      if (elapsed < 0) {
        frame = requestAnimationFrame(step);
        return;
      }
      const progress = duration === 0 ? 1 : Math.min(elapsed / duration, 1);
      // The last frame uses the real number, never the eased one: it must land on exactly what was typed.
      setShown(render(progress === 1 ? parsed.target : parsed.target * easeOut(progress), parsed));
      if (progress < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
    // The parsed pieces, not the object: a new object every render would restart the count every render.
  }, [isSeen, delayMs, value, parsed?.target, parsed?.decimals, parsed?.grouped, parsed?.prefix, parsed?.suffix]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!parsed) return <span className={className}>{value}</span>;

  /*
   * The finished text is laid out invisibly and the running number sits on top of it, so the cell is as wide at
   * "0" as at "15000" and nothing beside it moves while the count runs. `tabular-nums` keeps every digit the
   * same width, so the number itself does not jitter either.
   */
  return (
    <span ref={ref} className={`relative inline-flex justify-center tabular-nums ${className}`}>
      <span aria-hidden="true" className="invisible">{value}</span>
      <span aria-hidden="true" className="absolute inset-0 flex items-center justify-center">{shown}</span>
      <span className="sr-only">{value}</span>
    </span>
  );
}
