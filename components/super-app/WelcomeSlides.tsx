'use client';

import { useEffect, useRef, useState } from 'react';
import { HugeiconsIcon } from '@hugeicons/react';
import { ArrowLeft01Icon, ArrowRight01Icon, MusicNote01Icon, PauseIcon, PlayIcon, VolumeHighIcon, VolumeOffIcon } from '@hugeicons/core-free-icons';
import { uploadedFileSrc } from '@/lib/voice-message';
import { WelcomeSlide } from '@/services/welcome-banner.service';
import { Skeleton } from '@/components/ui/Skeleton';
import { AppStoreBadge, GooglePlayBadge } from './StoreBadges';

/** How long a picture stays (and an audio slide nobody played). A video stays until it ends. */
const IMAGE_MS = 4000;
const IDLE_AUDIO_MS = 5000;

const roundButtonClass = 'flex size-[36px] cursor-pointer items-center justify-center rounded-full bg-white/85 text-ink shadow-md transition-transform hover:scale-105';

/** A slide's place while its file downloads: the same light skeleton as the empty banner (on white, not the black). */
function SlideSkeleton() {
  return (
    <span className="absolute inset-0 bg-white">
      <Skeleton className="size-full" />
    </span>
  );
}

/**
 * A picture shown whole (never cropped), on a blurred copy of itself so the empty sides are not bare. A skeleton
 * until it has downloaded (and if it cannot), never a black box or a broken-picture icon.
 */
function WholePicture({ src }: { src: string }) {
  const [loadedSrc, setLoadedSrc] = useState<string | null>(null);
  const isLoaded = loadedSrc === src;
  return (
    <>
      {!isLoaded && <SlideSkeleton />}
      {/* eslint-disable-next-line @next/next/no-img-element -- banner files come from the backend's uploads folder */}
      <img src={src} alt="" aria-hidden className={`absolute inset-0 size-full scale-110 object-cover blur-xl ${isLoaded ? '' : 'invisible'}`} />
      {/* eslint-disable-next-line @next/next/no-img-element -- banner files come from the backend's uploads folder */}
      <img src={src} alt="" onLoad={() => setLoadedSrc(src)} className={`absolute inset-0 size-full object-contain ${isLoaded ? '' : 'invisible'}`} />
    </>
  );
}

/*
 * The welcome banner once an admin has uploaded slides: only the pictures, videos and audio themselves, whole (not
 * cropped), with one fixed thing on top: Google Play and App Store side by side at the bottom (no logo: the page's
 * header carries it). Pictures move on after 4 seconds, a video when it ends (muted until the visitor turns the sound on),
 * audio is its cover with a play button. The arrows (and dots) switch slides by hand. Only the slide on show loads
 * its video or audio, so five videos never download at once.
 */
export function WelcomeSlides({ slides }: { slides: WelcomeSlide[] }) {
  const [index, setIndex] = useState(0);
  const [isMuted, setIsMuted] = useState(true);
  const [isAudioPlaying, setIsAudioPlaying] = useState(false);
  // The video slide whose first frame has arrived; until then (no cover picture) its place is a skeleton.
  const [videoReadyId, setVideoReadyId] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement>(null);
  const position = index % slides.length;
  const current = slides[position];
  const goTo = (to: number) => {
    setIsAudioPlaying(false);
    setIndex(((to % slides.length) + slides.length) % slides.length);
  };
  const next = () => goTo(position + 1);

  // Pictures and unplayed audio move on by time; a video (or playing audio) moves on when it ends.
  useEffect(() => {
    if (slides.length < 2) return;
    if (current.kind === 'VIDEO' || (current.kind === 'AUDIO' && isAudioPlaying)) return;
    const timer = setTimeout(() => {
      setIsAudioPlaying(false);
      setIndex((value) => (value + 1) % slides.length);
    }, current.kind === 'AUDIO' ? IDLE_AUDIO_MS : IMAGE_MS);
    return () => clearTimeout(timer);
  }, [current, isAudioPlaying, slides.length]);

  const toggleAudio = () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (audio.paused) void audio.play().catch(() => setIsAudioPlaying(false));
    else audio.pause();
  };

  return (
    <div className="absolute inset-0 overflow-hidden bg-ink">
      {slides.map((slide, at) => {
        const isActive = at === position;
        const picture = slide.kind === 'IMAGE' ? slide.url : slide.coverUrl;
        // Pictures stay mounted (they fade); a video or audio exists only while it is on show.
        if (!isActive && !picture) return null;
        return (
          <div key={slide.id} className={`absolute inset-0 transition-opacity duration-700 ${isActive ? 'opacity-100' : 'opacity-0'}`} aria-hidden={!isActive}>
            {picture && <WholePicture src={uploadedFileSrc(picture)} />}
            {slide.kind === 'AUDIO' && !picture && (
              <div className="chip-soft flex size-full items-center justify-center text-ink/15">
                <HugeiconsIcon icon={MusicNote01Icon} size={160} />
              </div>
            )}
            {slide.kind === 'VIDEO' && isActive && !picture && videoReadyId !== slide.id && <SlideSkeleton />}
            {slide.kind === 'VIDEO' && isActive && (
              <video
                src={uploadedFileSrc(slide.url)}
                autoPlay
                muted={isMuted}
                playsInline
                loop={slides.length < 2}
                onEnded={next}
                onLoadedData={() => setVideoReadyId(slide.id)}
                onError={() => slides.length > 1 && setTimeout(next, 1000)}
                className="absolute inset-0 size-full object-contain"
              />
            )}
            {slide.kind === 'AUDIO' && isActive && (
              <audio ref={audioRef} src={uploadedFileSrc(slide.url)} preload="metadata" onPlay={() => setIsAudioPlaying(true)} onPause={() => setIsAudioPlaying(false)} onEnded={next} />
            )}
          </div>
        );
      })}

      {current.kind === 'VIDEO' && (
        <button type="button" onClick={() => setIsMuted((value) => !value)} aria-label={isMuted ? 'Sound on' : 'Sound off'} title={isMuted ? 'সাউন্ড চালু' : 'সাউন্ড বন্ধ'} className={`${roundButtonClass} absolute right-[16px] top-[16px] z-20`}>
          <HugeiconsIcon icon={isMuted ? VolumeOffIcon : VolumeHighIcon} size={18} />
        </button>
      )}
      {current.kind === 'AUDIO' && (
        <button
          type="button"
          onClick={toggleAudio}
          aria-label={isAudioPlaying ? 'Pause' : 'Play'}
          className="absolute left-1/2 top-1/2 z-20 flex size-[64px] -translate-x-1/2 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-white/90 text-ink shadow-lg transition-transform hover:scale-105"
        >
          <HugeiconsIcon icon={isAudioPlaying ? PauseIcon : PlayIcon} size={28} />
        </button>
      )}

      {slides.length > 1 && (
        <>
          <button type="button" onClick={() => goTo(position - 1)} aria-label="Previous" className={`${roundButtonClass} absolute left-[12px] top-1/2 z-20 -translate-y-1/2`}>
            <HugeiconsIcon icon={ArrowLeft01Icon} size={20} />
          </button>
          <button type="button" onClick={next} aria-label="Next" className={`${roundButtonClass} absolute right-[12px] top-1/2 z-20 -translate-y-1/2`}>
            <HugeiconsIcon icon={ArrowRight01Icon} size={20} />
          </button>
          <div className="absolute bottom-[80px] left-1/2 z-20 flex -translate-x-1/2 items-center gap-[5px]">
            {slides.map((slide, at) => (
              <button
                key={slide.id}
                type="button"
                onClick={() => goTo(at)}
                aria-label={`Slide ${at + 1}`}
                className={`h-[6px] cursor-pointer rounded-full shadow transition-all ${at === position ? 'w-[18px] bg-white' : 'w-[6px] bg-white/50'}`}
              />
            ))}
          </div>
        </>
      )}

      {/* Fixed: Google Play and App Store side by side at the very bottom. */}
      <div className="absolute bottom-[16px] left-1/2 z-20 flex -translate-x-1/2 items-center gap-[12px]">
        <GooglePlayBadge />
        <AppStoreBadge />
      </div>
    </div>
  );
}
