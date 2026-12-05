'use client';

import { useEffect, useRef, useState } from 'react';
import { HugeiconsIcon } from '@hugeicons/react';
import { Mic01Icon, PauseIcon, PlayIcon } from '@hugeicons/core-free-icons';
import { formatVoiceTime, readVoiceUrl } from '@/lib/voice-message';

/** Only one voice message plays at a time, as in WhatsApp: starting one pauses the one before. */
let playing: HTMLAudioElement | null = null;

/*
 * A voice message inside a chat bubble: play / pause, a bar to see and move the position, and the time (the length
 * until it plays, then where it is).
 */
export function VoiceMessagePlayer({ fileUrl }: { fileUrl: string }) {
  const { src, seconds } = readVoiceUrl(fileUrl);
  const audioRef = useRef<HTMLAudioElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [position, setPosition] = useState(0);
  const [hasFailed, setHasFailed] = useState(false);
  // The sender's count; else what the browser reads once it loads (not for Chrome's webm, which says Infinity).
  const [loadedLength, setLoadedLength] = useState(0);

  useEffect(() => {
    const audio = audioRef.current;
    return () => {
      if (audio && playing === audio) playing = null;
      audio?.pause();
    };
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
    if (playing && playing !== audio) playing.pause();
    playing = audio;
    audio.play().catch(() => setHasFailed(true));
  };

  const seek = (event: React.MouseEvent<HTMLDivElement>) => {
    const audio = audioRef.current;
    if (!audio || length <= 0) return;
    const box = event.currentTarget.getBoundingClientRect();
    audio.currentTime = Math.max(0, Math.min(1, (event.clientX - box.left) / box.width)) * length;
    setPosition(audio.currentTime);
  };

  if (hasFailed) {
    return <p className="text-[13px] font-medium text-muted">ভয়েস মেসেজটি চালানো যাচ্ছে না।</p>;
  }

  return (
    <div className="flex w-[240px] max-w-full items-center gap-[10px] py-[2px]">
      <audio
        ref={audioRef}
        src={src}
        preload="none"
        onPlay={() => setIsPlaying(true)}
        onPause={() => setIsPlaying(false)}
        onEnded={() => {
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
      <button
        type="button"
        onClick={toggle}
        aria-label={isPlaying ? 'Pause voice message' : 'Play voice message'}
        className="flex size-[36px] shrink-0 cursor-pointer items-center justify-center rounded-full bg-primary text-white hover:bg-primary/90"
      >
        <HugeiconsIcon icon={isPlaying ? PauseIcon : PlayIcon} size={18} fill="currentColor" />
      </button>
      <div className="flex min-w-0 flex-1 flex-col gap-[4px]">
        <div role="slider" aria-label="Voice message position" aria-valuemin={0} aria-valuemax={Math.round(length)} aria-valuenow={Math.round(position)} tabIndex={-1} onClick={seek} className="relative h-[14px] cursor-pointer">
          <span className="absolute inset-x-0 top-1/2 h-[4px] -translate-y-1/2 rounded-full bg-muted/30" />
          <span className="absolute left-0 top-1/2 h-[4px] -translate-y-1/2 rounded-full bg-primary" style={{ width: `${progress * 100}%` }} />
          <span className="absolute top-1/2 size-[12px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary" style={{ left: `${progress * 100}%` }} />
        </div>
        <span className="flex items-center gap-[4px] text-[11px] font-medium text-muted">
          <HugeiconsIcon icon={Mic01Icon} size={12} />
          {formatVoiceTime(isPlaying || position > 0 ? position : length)}
        </span>
      </div>
    </div>
  );
}
