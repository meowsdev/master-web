'use client';

import { useId } from 'react';
import { useT } from '@/lib/i18n';

/*
 * The brand's loading mark: the supeer heart (public/brand/icon.svg, drawn inline so it can move). Its two pieces part
 * a little and join again and the heart beats as they meet: the app connecting people. No glow or shadow behind it
 * (owner's choice). Pure CSS transforms (globals.css, "Brand loader"), so it stays smooth on any phone; with
 * "reduce motion" on it only fades gently.
 *
 * Use it where a whole area waits for its data (LoadingState wraps it with a label); small waits inside a button keep
 * their own spinner, and data-shaped places (lists, cards) use Skeleton.
 */
export function BrandLoader({ size = 48 }: { size?: number }) {
  // Gradient and filter ids must be unique per loader on the page (several can show at once).
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  return (
    <span className="brand-loader relative inline-flex shrink-0 items-center justify-center" style={{ width: size, height: size }}>
      <svg viewBox="0 0 55 55" width={size} height={size} fill="none" aria-hidden className="brand-loader-heart relative">
        <path
          d="M24.8888 10.3388L27.0704 11.9706L19.8517 17.4751C17.8416 19.0079 17.6593 21.9673 19.4661 23.7351C20.834 25.0736 22.9401 25.3018 24.5629 24.2876L29.1743 21.4053C29.7863 21.023 30.5849 21.1395 31.062 21.6807L42.717 34.9037C40.7167 37.4398 38.1067 39.9813 34.7923 42.4345C31.5308 44.8486 29.9 46.0556 27.0708 46.0556C24.2417 46.0556 22.6109 44.8486 19.3495 42.4346L19.3493 42.4345C2.22541 29.7601 3.90525 14.7368 11.3291 10.183C16.9858 6.71319 21.923 8.11149 24.8888 10.3388Z"
          fill={`url(#${uid}a)`}
        />
        <g className="brand-loader-piece" filter={`url(#${uid}f)`}>
          <path
            d="M42.8117 10.183C48.7984 13.8554 51.0498 24.3365 42.7161 34.9037L31.0611 21.6807C30.584 21.1395 29.7853 21.023 29.1734 21.4054L24.562 24.2876C22.9392 25.3018 20.833 25.0736 19.4652 23.7351C17.6584 21.9673 17.8407 19.0079 19.8508 17.4751L27.0695 11.9706L29.2519 10.3388C32.2177 8.11149 37.1548 6.71319 42.8117 10.183Z"
            fill={`url(#${uid}b)`}
          />
        </g>
        <defs>
          <filter id={`${uid}f`} x="12" y="4" width="40" height="37" filterUnits="userSpaceOnUse" colorInterpolationFilters="sRGB">
            <feFlood floodOpacity="0" result="BackgroundImageFix" />
            <feColorMatrix in="SourceAlpha" type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 127 0" result="hardAlpha" />
            <feOffset dx="-1.17842" dy="1.17842" />
            <feGaussianBlur stdDeviation="1.17842" />
            <feComposite in2="hardAlpha" operator="out" />
            <feColorMatrix type="matrix" values="0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 1 0" />
            <feBlend mode="normal" in2="BackgroundImageFix" result="shadow" />
            <feBlend mode="normal" in="SourceGraphic" in2="shadow" result="shape" />
          </filter>
          <linearGradient id={`${uid}a`} x1="16.8369" y1="14.0592" x2="34.8626" y2="37.3469" gradientUnits="userSpaceOnUse">
            <stop stopColor="#FFD60C" />
            <stop offset="0.5" stopColor="#38C792" />
            <stop offset="1" stopColor="#3388FE" />
          </linearGradient>
          <linearGradient id={`${uid}b`} x1="27.0705" y1="12.3048" x2="42.8912" y2="34.4537" gradientUnits="userSpaceOnUse">
            <stop stopColor="#FF63A0" />
            <stop offset="1" stopColor="#FC413D" />
          </linearGradient>
        </defs>
      </svg>
    </span>
  );
}

/** An area waiting for its data: the brand loader in the middle, with an optional line under it. */
export function LoadingState({ label, size = 44, className = '' }: { label?: string; size?: number; className?: string }) {
  const t = useT();

  return (
    <div role="status" aria-live="polite" aria-label={label ? t(label) : t('Loading')} className={`flex flex-col items-center justify-center gap-[12px] py-[24px] ${className}`}>
      <BrandLoader size={size} />
      {label && <p className="text-[13px] font-medium text-muted">{t(label)}</p>}
    </div>
  );
}
