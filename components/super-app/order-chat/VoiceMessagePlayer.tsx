'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useT } from '@/lib/i18n';
import { HugeiconsIcon } from '@hugeicons/react';
import { Mic01Icon, PauseIcon, PlayIcon } from '@hugeicons/core-free-icons';
import { avatarTone } from '@/lib/avatar-tone';
import { formatVoiceTime, readVoiceUrl } from '@/lib/voice-message';
import { useExclusiveMedia } from '@/lib/single-playback';

const BAR_COUNT = 38;

/*
 * The bars behind the position. A voice message is stored as sound only, with no measured peaks, so the shape is
 * worked out from its own address: the same message always draws the same bars (it never jumps about between
 * renders), and it reads like a voice — short quiet bars with louder ones between them.
 */
function barsFor(src: string): number[] {
  let seed = 0;
  for (let index = 0; index < src.length; index += 1) seed = (seed * 31 + src.charCodeAt(index)) >>> 0;
  const bars: number[] = [];
  for (let index = 0; index < BAR_COUNT; index += 1) {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    const random = (seed >>> 8) / 0xffffff;
    // A gentle swell towards the middle, as a spoken sentence looks, plus the roughness of the voice itself.
    const swell = Math.sin((index / (BAR_COUNT - 1)) * Math.PI);
    bars.push(Math.max(0.18, Math.min(1, 0.25 + 0.55 * random + 0.35 * swell * random)));
  }
  return bars;
}

interface VoiceMessagePlayerProps {
  fileUrl: string;
  /** The sender's picture, shown in the card like WhatsApp's; their initial when there is none. */
  senderPhoto?: string | null;
  senderName?: string | null;
  /** Colours the initial circle; the sender's id keeps one person one colour. */
  senderId?: string;
  /** My own message: the card sits on the mint bubble, so the bars are a shade stronger. */
  isMine?: boolean;
}

/*
 * A voice message in a chat bubble, built like WhatsApp's: the sender's round picture with a small microphone on it,
 * play / pause, the sound's bars with a dot that can be dragged to move about, and under them the length (the time
 * played once it starts). The bubble itself adds the clock and the ticks under this.
 */
export function VoiceMessagePlayer({ fileUrl, senderPhoto, senderName, senderId, isMine = false }: VoiceMessagePlayerProps) {
  const t = useT();
  const { src, seconds } = readVoiceUrl(fileUrl);
  const audioRef = useRef<HTMLAudioElement>(null);
  const barsRef = useRef<HTMLDivElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [position, setPosition] = useState(0);
  const [hasFailed, setHasFailed] = useState(false);
  const [wasPlayed, setWasPlayed] = useState(false);
  // The sender's count; else what the browser reads once it loads (not for Chrome's webm, which says Infinity).
  const [loadedLength, setLoadedLength] = useState(0);
  const bars = useMemo(() => barsFor(src), [src]);
  // One sound at a time in the whole app: starting this stops the voice message, video or banner that was playing.
  const exclusive = useExclusiveMedia(audioRef);

  useEffect(() => {
    const audio = audioRef.current;
    return () => audio?.pause();
  }, []);

  const length = seconds || loadedLength;
  const progress = length > 0 ? Math.min(1, position / length) : 0;

  const toggle = () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (!audio.paused) {
      audio.pause();
      return;
    }
    setWasPlayed(true);
    audio.play().catch(() => setHasFailed(true));
  };

  /** Move to where the finger or mouse is on the bars; dragging keeps moving it (WhatsApp's dot). */
  const seekTo = (clientX: number) => {
    const audio = audioRef.current;
    const box = barsRef.current?.getBoundingClientRect();
    if (!audio || !box || length <= 0) return;
    const at = Math.max(0, Math.min(1, (clientX - box.left) / box.width)) * length;
    audio.currentTime = at;
    setPosition(at);
  };

  if (hasFailed) {
    return <p className="text-[13px] font-medium text-muted">{t('This voice message cannot be played.')}</p>;
  }

  const initial = (senderName || '?').trim().charAt(0).toUpperCase() || '?';

  return (
    <div className="flex w-[252px] max-w-full items-center gap-[8px] py-[2px]">
      <audio
        ref={audioRef}
        src={src}
        preload="none"
        onPlay={() => {
          exclusive.onPlay();
          setIsPlaying(true);
        }}
        onPause={() => {
          exclusive.onPause();
          setIsPlaying(false);
        }}
        onEnded={() => {
          exclusive.onEnded();
          setIsPlaying(false);
          setPosition(0);
        }}
        onTimeUpdate={(event) => setPosition(event.currentTarget.currentTime)}
        onLoadedMetadata={(event) => {
          const duration = event.currentTarget.duration;
          if (Number.isFinite(duration)) setLoadedLength(duration);
        }}
        onError={() => setHasFailed(true)}
      />

      {/* The sender's picture with the microphone badge, as WhatsApp shows it. */}
      <span className="relative shrink-0">
        {senderPhoto ? (
          // eslint-disable-next-line @next/next/no-img-element -- photo URLs come from arbitrary upload hosts
          <img src={senderPhoto} alt="" className="size-[40px] rounded-full object-cover" />
        ) : (
          <span className={`flex size-[40px] items-center justify-center rounded-full text-[16px] font-semibold ${avatarTone(senderId ?? src)}`}>{initial}</span>
        )}
        <span className={`absolute -bottom-[1px] -right-[1px] flex size-[16px] items-center justify-center rounded-full ${isMine ? 'bg-secondary' : 'bg-white'}`}>
          <HugeiconsIcon icon={Mic01Icon} size={12} strokeWidth={2} className={wasPlayed ? 'text-muted' : 'text-primary'} />
        </span>
      </span>

      <button
        type="button"
        onClick={toggle}
        aria-label={isPlaying ? t('Pause voice message') : t('Play voice message')}
        className="flex size-[26px] shrink-0 cursor-pointer items-center justify-center rounded-full text-ink hover:bg-ink/5"
      >
        <HugeiconsIcon icon={isPlaying ? PauseIcon : PlayIcon} size={20} fill="currentColor" />
      </button>

      <span className="flex min-w-0 flex-1 flex-col gap-[3px]">
        {/* The bars: played ones in the brand green, the rest grey, with the dot at the position. */}
        <span
          ref={barsRef}
          role="slider"
          aria-label={t('Voice message position')}
          aria-valuemin={0}
          aria-valuemax={Math.round(length)}
          aria-valuenow={Math.round(position)}
          tabIndex={-1}
          onPointerDown={(event) => {
            event.currentTarget.setPointerCapture(event.pointerId);
            seekTo(event.clientX);
          }}
          onPointerMove={(event) => {
            if (event.currentTarget.hasPointerCapture(event.pointerId)) seekTo(event.clientX);
          }}
          className="relative flex h-[26px] cursor-pointer touch-none items-center gap-[2px]"
        >
          {bars.map((height, index) => (
            <span
              key={index}
              className={`w-[2px] flex-1 rounded-full ${index / BAR_COUNT < progress ? 'bg-primary' : isMine ? 'bg-ink/20' : 'bg-ink/15'}`}
              style={{ height: `${Math.round(height * 22)}px` }}
            />
          ))}
          <span className="pointer-events-none absolute top-1/2 size-[11px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary shadow-sm" style={{ left: `${progress * 100}%` }} />
        </span>
        <span className="text-[11px] font-medium text-muted">{formatVoiceTime(isPlaying || position > 0 ? position : length)}</span>
      </span>
    </div>
  );
}
