'use client';

import { PointerEvent as ReactPointerEvent, useCallback, useEffect, useRef, useState, WheelEvent as ReactWheelEvent } from 'react';
import { HugeiconsIcon } from '@hugeicons/react';
import { Cancel01Icon, Download04Icon, ZoomInAreaIcon, ZoomOutAreaIcon } from '@hugeicons/core-free-icons';
import { useImageViewerStore } from '@/store/useImageViewerStore';
import { useT } from '@/lib/i18n';

const MIN_SCALE = 1;
const MAX_SCALE = 5;
const STEP = 1.5;
const DOUBLE_TAP_MS = 300;
/** A press that moves less than this is a tap, not a drag. */
const TAP_SLOP_PX = 6;

type Point = { x: number; y: number };
const clampScale = (scale: number) => Math.min(MAX_SCALE, Math.max(MIN_SCALE, scale));
const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
const middle = (a: Point, b: Point) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });

/*
 * A picture full screen, in the same tab (a chat photo, a KYC document...). Zoom with the buttons, the mouse wheel, two
 * fingers or a double tap / double click; drag to move around a zoomed picture. ✕, Esc or a tap beside the picture
 * closes it, back to where the reader was. Mounted once in app/page.tsx; opened through useImageViewerStore.
 */
export function ImageViewer() {
  const image = useImageViewerStore((state) => state.image);
  const close = useImageViewerStore((state) => state.close);
  if (!image) return null;
  // key: a new picture starts unzoomed.
  return <ImageViewerScreen key={image.src} src={image.src} alt={image.alt} onClose={close} />;
}

function ImageViewerScreen({ src, alt, onClose }: { src: string; alt: string; onClose: () => void }) {
  const t = useT();
  const stageRef = useRef<HTMLDivElement>(null);
  const imageRef = useRef<HTMLImageElement>(null);
  const [view, setViewState] = useState({ scale: 1, x: 0, y: 0 });
  // The latest view for event handlers (several wheel or pointer events can come before the next render).
  const viewRef = useRef(view);
  const setView = useCallback((next: typeof view) => {
    viewRef.current = next;
    setViewState(next);
  }, []);
  // While a finger or the mouse is down the picture follows it at once; otherwise zoom steps glide.
  const [isHeld, setIsHeld] = useState(false);

  // Pointers on the screen now, and where a drag or pinch started.
  const pointers = useRef(new Map<number, Point>());
  const gesture = useRef<{ start: typeof view; from: Point; distance: number; moved: boolean } | null>(null);
  const lastTap = useRef<{ at: number; point: Point } | null>(null);

  /** Keeps a zoomed picture from being dragged off the screen; unzoomed it sits in the middle. */
  const settle = useCallback((next: typeof view) => {
    const stage = stageRef.current;
    const picture = imageRef.current;
    if (!stage || !picture || next.scale <= 1) return { scale: clampScale(next.scale), x: 0, y: 0 };
    const roomX = Math.max(0, (picture.offsetWidth * next.scale - stage.clientWidth) / 2);
    const roomY = Math.max(0, (picture.offsetHeight * next.scale - stage.clientHeight) / 2);
    return { scale: next.scale, x: Math.min(roomX, Math.max(-roomX, next.x)), y: Math.min(roomY, Math.max(-roomY, next.y)) };
  }, []);

  /** Point on the stage, measured from its middle (where the picture's middle sits before any move). */
  const fromCenter = useCallback((clientX: number, clientY: number): Point => {
    const box = stageRef.current?.getBoundingClientRect();
    return box ? { x: clientX - box.left - box.width / 2, y: clientY - box.top - box.height / 2 } : { x: 0, y: 0 };
  }, []);

  /** Zooms to `scale`, keeping the spot under `at` (from the middle) where it is. */
  const zoomTo = useCallback(
    (scale: number, at: Point = { x: 0, y: 0 }, base = viewRef.current) => {
      const next = clampScale(scale);
      const ratio = next / base.scale;
      setView(settle({ scale: next, x: at.x - (at.x - base.x) * ratio, y: at.y - (at.y - base.y) * ratio }));
    },
    [settle, setView],
  );

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
      else if (event.key === '+' || event.key === '=') zoomTo(viewRef.current.scale * STEP);
      else if (event.key === '-') zoomTo(viewRef.current.scale / STEP);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose, zoomTo]);

  const onWheel = (event: ReactWheelEvent) => {
    zoomTo(viewRef.current.scale * (event.deltaY < 0 ? 1.15 : 1 / 1.15), fromCenter(event.clientX, event.clientY));
  };

  const beginGesture = () => {
    const points = [...pointers.current.values()];
    gesture.current = {
      start: viewRef.current,
      from: points.length >= 2 ? middle(points[0], points[1]) : points[0],
      distance: points.length >= 2 ? distance(points[0], points[1]) : 0,
      moved: gesture.current?.moved ?? false,
    };
  };

  const onPointerDown = (event: ReactPointerEvent) => {
    if ((event.target as HTMLElement).closest('button')) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    pointers.current.set(event.pointerId, fromCenter(event.clientX, event.clientY));
    if (pointers.current.size === 1) gesture.current = null;
    setIsHeld(true);
    beginGesture();
  };

  const onPointerMove = (event: ReactPointerEvent) => {
    if (!pointers.current.has(event.pointerId) || !gesture.current) return;
    pointers.current.set(event.pointerId, fromCenter(event.clientX, event.clientY));
    const points = [...pointers.current.values()];
    const { start, from } = gesture.current;
    if (points.length >= 2) {
      // Pinch: zoom by how far the fingers spread, around the point between them (which also pans).
      const now = middle(points[0], points[1]);
      const scale = clampScale(start.scale * (distance(points[0], points[1]) / (gesture.current.distance || 1)));
      const ratio = scale / start.scale;
      gesture.current.moved = true;
      setView(settle({ scale, x: now.x - (from.x - start.x) * ratio, y: now.y - (from.y - start.y) * ratio }));
    } else if (points.length === 1) {
      const moved = distance(points[0], from) > TAP_SLOP_PX;
      if (moved) gesture.current.moved = true;
      if (start.scale > 1 && gesture.current.moved) setView(settle({ scale: start.scale, x: start.x + points[0].x - from.x, y: start.y + points[0].y - from.y }));
    }
  };

  const onPointerUp = (event: ReactPointerEvent) => {
    const point = pointers.current.get(event.pointerId);
    pointers.current.delete(event.pointerId);
    const wasTap = pointers.current.size === 0 && gesture.current && !gesture.current.moved && point;
    if (pointers.current.size > 0) {
      beginGesture();
      return;
    }
    gesture.current = null;
    setIsHeld(false);
    if (!wasTap || !point) return;
    // Double tap / double click: zoom in there, or back out.
    const now = Date.now();
    if (lastTap.current && now - lastTap.current.at < DOUBLE_TAP_MS && distance(lastTap.current.point, point) < 30) {
      lastTap.current = null;
      if (viewRef.current.scale > 1) setView({ scale: 1, x: 0, y: 0 });
      else zoomTo(2.5, point);
      return;
    }
    lastTap.current = { at: now, point };
    // A single tap beside the picture (not zoomed) closes, as in WhatsApp.
    const onPicture = event.target === imageRef.current;
    if (!onPicture && viewRef.current.scale === 1) {
      window.setTimeout(() => {
        if (lastTap.current?.at === now) onClose();
      }, DOUBLE_TAP_MS);
    }
  };

  const toolButton = 'flex size-[40px] cursor-pointer items-center justify-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/20 disabled:cursor-default disabled:opacity-40';

  return (
    <div role="dialog" aria-modal="true" aria-label={alt} className="fixed inset-0 z-[200] flex flex-col bg-black/90">
      <div className="flex shrink-0 items-center justify-end gap-[8px] p-[12px]">
        <button type="button" onClick={() => zoomTo(view.scale / STEP)} disabled={view.scale <= MIN_SCALE} aria-label={t('Zoom out')} title={t('Zoom out')} className={toolButton}>
          <HugeiconsIcon icon={ZoomOutAreaIcon} size={20} />
        </button>
        <span className="min-w-[48px] text-center text-[13px] font-semibold text-white/80">{Math.round(view.scale * 100)}%</span>
        <button type="button" onClick={() => zoomTo(view.scale * STEP)} disabled={view.scale >= MAX_SCALE} aria-label={t('Zoom in')} title={t('Zoom in')} className={toolButton}>
          <HugeiconsIcon icon={ZoomInAreaIcon} size={20} />
        </button>
        <a href={src} download target="_blank" rel="noopener noreferrer" aria-label={t('Download')} title={t('Download')} className={toolButton}>
          <HugeiconsIcon icon={Download04Icon} size={20} />
        </a>
        <button type="button" onClick={onClose} autoFocus aria-label={t('Close')} title={t('Close (Esc)')} className={toolButton}>
          <HugeiconsIcon icon={Cancel01Icon} size={22} />
        </button>
      </div>
      <div
        ref={stageRef}
        onWheel={onWheel}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        className={`relative flex min-h-0 flex-1 touch-none select-none items-center justify-center overflow-hidden p-[12px] ${view.scale > 1 ? 'cursor-grab active:cursor-grabbing' : ''}`}
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- uploaded files and in-memory pictures, shown as they are */}
        <img
          ref={imageRef}
          src={src}
          alt={alt}
          draggable={false}
          style={{ transform: `translate(${view.x}px, ${view.y}px) scale(${view.scale})`, transition: isHeld ? 'none' : 'transform 120ms ease-out' }}
          className="max-h-full max-w-full object-contain will-change-transform"
        />
      </div>
    </div>
  );
}
