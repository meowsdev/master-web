'use client';

import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { HugeiconsIcon } from '@hugeicons/react';
import { ArrowLeft01Icon, ArrowRight01Icon, MusicNote01Icon, PauseIcon, PlayIcon, VolumeHighIcon, VolumeOffIcon } from '@hugeicons/core-free-icons';
import { uploadedFileSrc } from '@/lib/voice-message';
import { WelcomeSlide, youTubeIdOf } from '@/services/welcome-banner.service';
import { Skeleton } from '@/components/ui/Skeleton';
import { AppStoreBadge, GooglePlayBadge } from './StoreBadges';
import { useT } from '@/lib/i18n';
import { useExclusiveMedia, useExclusivePlayback } from '@/lib/single-playback';

/** How long a picture stays (and an audio slide nobody played). A video stays until it ends. */
const IMAGE_MS = 4000;
const IDLE_AUDIO_MS = 5000;
/** A YouTube video that never starts (blocked, deleted, no network) must not freeze the banner. */
const YOUTUBE_GIVE_UP_MS = 15000;

/* ---- YouTube (a video slide is a link, not an upload) ---------------------------------------------------------- */

interface YouTubePlayer {
  mute: () => void;
  unMute: () => void;
  playVideo: () => void;
  seekTo: (seconds: number, allowSeekAhead: boolean) => void;
  destroy: () => void;
}
interface YouTubeApi {
  Player: new (element: HTMLElement, options: unknown) => YouTubePlayer;
  PlayerState: { ENDED: number };
}
type YouTubeWindow = Window & {
  YT?: YouTubeApi;
  onYouTubeIframeAPIReady?: () => void;
};

let apiPromise: Promise<YouTubeApi> | null = null;
/** Loads YouTube's iframe API once for the page; every video slide shares it. */
function loadYouTubeApi(): Promise<YouTubeApi> {
  const browser = window as YouTubeWindow;
  if (browser.YT?.Player) return Promise.resolve(browser.YT);
  apiPromise ??= new Promise<YouTubeApi>((resolve) => {
    const earlier = browser.onYouTubeIframeAPIReady;
    browser.onYouTubeIframeAPIReady = () => {
      earlier?.();
      if (browser.YT) resolve(browser.YT);
    };
    const script = document.createElement('script');
    script.src = 'https://www.youtube.com/iframe_api';
    script.async = true;
    document.head.appendChild(script);
  });
  return apiPromise;
}

/**
 * One video slide: the admin's YouTube video, muted and playing by itself (browsers block sound until the visitor
 * asks for it, so the banner's sound button unmutes it). The slide moves on the moment the video ends, so a 5-minute
 * video stays 5 minutes. A single slide loops instead.
 */
function YouTubeSlide({ videoId, isMuted, shouldLoop, onEnded }: { videoId: string; isMuted: boolean; shouldLoop: boolean; onEnded: () => void }) {
  const holder = useRef<HTMLDivElement>(null);
  const playerRef = useRef<YouTubePlayer | null>(null);
  const [isReady, setIsReady] = useState(false);
  // The newest callbacks, so building the player once never holds on to a stale one.
  const latest = useRef({ onEnded, shouldLoop, isMuted });
  useEffect(() => {
    latest.current = { onEnded, shouldLoop, isMuted };
  });

  useEffect(() => {
    const mountPoint = holder.current;
    let isGone = false;
    const giveUp = setTimeout(() => latest.current.onEnded(), YOUTUBE_GIVE_UP_MS);
    void loadYouTubeApi()
      .then((YT) => {
        if (isGone || !mountPoint) return;
        // The API replaces the element it is given, so it gets a plain child React does not own.
        const mount = document.createElement('div');
        mount.className = 'size-full';
        mountPoint.replaceChildren(mount);
        playerRef.current = new YT.Player(mount, {
          videoId,
          width: '100%',
          height: '100%',
          playerVars: { autoplay: 1, mute: 1, controls: 0, disablekb: 1, fs: 0, iv_load_policy: 3, modestbranding: 1, playsinline: 1, rel: 0 },
          events: {
            onReady: (event: { target: YouTubePlayer }) => {
              clearTimeout(giveUp);
              setIsReady(true);
              if (latest.current.isMuted) event.target.mute();
              else event.target.unMute();
              event.target.playVideo();
            },
            onStateChange: (event: { data: number; target: YouTubePlayer }) => {
              if (event.data !== YT.PlayerState.ENDED) return;
              if (latest.current.shouldLoop) {
                event.target.seekTo(0, true);
                event.target.playVideo();
              } else latest.current.onEnded();
            },
            onError: () => latest.current.onEnded(),
          },
        });
      })
      .catch(() => latest.current.onEnded());
    return () => {
      isGone = true;
      clearTimeout(giveUp);
      playerRef.current?.destroy();
      playerRef.current = null;
      mountPoint?.replaceChildren();
    };
  }, [videoId]);

  useEffect(() => {
    if (!isReady) return;
    if (isMuted) playerRef.current?.mute();
    else playerRef.current?.unMute();
  }, [isMuted, isReady]);

  return (
    <>
      {!isReady && <SlideSkeleton />}
      {/* No clicks reach the player: a pause would stop the banner, and the sound button is the banner's own. */}
      <div ref={holder} className={`pointer-events-none absolute inset-0 size-full ${isReady ? '' : 'invisible'}`} />
    </>
  );
}

/** A touch screen hides the controls this long after a video starts playing. */
const TOUCH_HIDE_MS = 3000;

const NO_HOVER = '(hover: none)';
const subscribeToPointer = (onChange: () => void) => {
  const query = window.matchMedia(NO_HOVER);
  query.addEventListener('change', onChange);
  return () => query.removeEventListener('change', onChange);
};
/**
 * True on a screen that cannot hover (a phone or tablet). There the arrows and badges are tapped in and out instead
 * of appearing under the mouse; on the server and on a mouse it is false, so nothing changes for desktop.
 */
const useIsTouchScreen = () =>
  useSyncExternalStore(
    subscribeToPointer,
    () => window.matchMedia(NO_HOVER).matches,
    () => false,
  );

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
 * The welcome banner once an admin has added slides: only the pictures, videos and audio themselves, whole (not
 * cropped), with one fixed thing on top: Google Play and App Store side by side at the bottom (no logo: the page's
 * header carries it). Pictures move on after 4 seconds, a video when it ends (muted until the visitor turns the sound on),
 * audio is its cover with a play button. A video slide is the admin's YouTube link, played in YouTube's own player
 * (uploaded videos from before 2026-12-10 still play as files). The arrows (and dots) switch slides by hand. Only the
 * slide on show loads its video or audio, so five videos never download at once.
 * The arrows and the store badges hide themselves on a mouse and fade in while the pointer is over the banner
 * (`banner-hover-zone` / `banner-on-hover` in globals.css). A touch screen cannot hover, so there they start shown, a
 * tap anywhere on the banner puts them away or brings them back, and a playing video hides them after 3 seconds.
 */
export function WelcomeSlides({ slides }: { slides: WelcomeSlide[] }) {
  const t = useT();
  const [index, setIndex] = useState(0);
  const [isMuted, setIsMuted] = useState(true);
  const [isAudioPlaying, setIsAudioPlaying] = useState(false);
  // The video slide whose first frame has arrived; until then (no cover picture) its place is a skeleton.
  const [videoReadyId, setVideoReadyId] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement>(null);
  // One sound at a time (lib/single-playback). A banner video plays muted, so it takes the sound only once the
  // visitor turns it on; anything else starting puts it back to muted instead of stopping the banner.
  const audioExclusive = useExclusiveMedia(audioRef);
  const position = index % slides.length;
  const current = slides[position];
  useExclusivePlayback(!isMuted && current.kind === 'VIDEO', () => setIsMuted(true));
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

  // Touch screens: the controls are shown until a tap hides them, and a playing video hides them by itself.
  const isTouch = useIsTouchScreen();
  const [showOnTouch, setShowOnTouch] = useState(true);
  useEffect(() => {
    if (!isTouch || current.kind !== 'VIDEO' || !showOnTouch) return;
    const timer = setTimeout(() => setShowOnTouch(false), TOUCH_HIDE_MS);
    return () => clearTimeout(timer);
  }, [isTouch, current.kind, showOnTouch, position]);
  /** A tap on the banner itself (not on an arrow, a badge or a button) shows the controls or puts them away. */
  const tapBanner = (event: { target: EventTarget | null }) => {
    if (!isTouch) return;
    if (event.target instanceof Element && event.target.closest('button, a')) return;
    setShowOnTouch((value) => !value);
  };
  // On a mouse the CSS does it (banner-on-hover); on touch this class does.
  const controlsClass = isTouch ? `transition-opacity duration-200 ${showOnTouch ? 'opacity-100' : 'pointer-events-none opacity-0'}` : 'banner-on-hover';

  const toggleAudio = () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (audio.paused) void audio.play().catch(() => setIsAudioPlaying(false));
    else audio.pause();
  };

  return (
    // The tap handler is for touch only; every control inside stays reachable by keyboard and by mouse.
    <div className="banner-hover-zone absolute inset-0 overflow-hidden bg-ink" onClick={tapBanner}>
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
            {slide.kind === 'VIDEO' && isActive && youTubeIdOf(slide.url) && (
              <YouTubeSlide videoId={youTubeIdOf(slide.url) as string} isMuted={isMuted} shouldLoop={slides.length < 2} onEnded={next} />
            )}
            {slide.kind === 'VIDEO' && isActive && !picture && !youTubeIdOf(slide.url) && videoReadyId !== slide.id && <SlideSkeleton />}
            {slide.kind === 'VIDEO' && isActive && !youTubeIdOf(slide.url) && (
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
              <audio
                ref={audioRef}
                src={uploadedFileSrc(slide.url)}
                preload="metadata"
                onPlay={() => {
                  audioExclusive.onPlay();
                  setIsAudioPlaying(true);
                }}
                onPause={() => {
                  audioExclusive.onPause();
                  setIsAudioPlaying(false);
                }}
                onEnded={() => {
                  audioExclusive.onEnded();
                  next();
                }}
              />
            )}
          </div>
        );
      })}

      {current.kind === 'VIDEO' && (
        <button type="button" onClick={() => setIsMuted((value) => !value)} aria-label={isMuted ? 'Sound on' : 'Sound off'} title={isMuted ? 'Sound on' : 'Sound off'} className={`${roundButtonClass} absolute right-[16px] top-[16px] z-20`}>
          <HugeiconsIcon icon={isMuted ? VolumeOffIcon : VolumeHighIcon} size={18} />
        </button>
      )}
      {current.kind === 'AUDIO' && (
        <button
          type="button"
          onClick={toggleAudio}
          aria-label={isAudioPlaying ? t('Pause') : t('Play')}
          className="absolute left-1/2 top-1/2 z-20 flex size-[64px] -translate-x-1/2 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-white/90 text-ink shadow-lg transition-transform hover:scale-105"
        >
          <HugeiconsIcon icon={isAudioPlaying ? PauseIcon : PlayIcon} size={28} />
        </button>
      )}

      {slides.length > 1 && (
        <>
          <button type="button" onClick={() => goTo(position - 1)} aria-label={t('Previous')} className={`${roundButtonClass} ${controlsClass} absolute left-[12px] top-1/2 z-20 -translate-y-1/2`}>
            <HugeiconsIcon icon={ArrowLeft01Icon} size={20} />
          </button>
          <button type="button" onClick={next} aria-label={t('Next')} className={`${roundButtonClass} ${controlsClass} absolute right-[12px] top-1/2 z-20 -translate-y-1/2`}>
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

      {/* Google Play and App Store side by side at the very bottom; on a mouse they come in on hover (owner, 2026-12-10). */}
      <div className={`${controlsClass} absolute bottom-[16px] left-1/2 z-20 flex -translate-x-1/2 items-center gap-[12px]`}>
        <GooglePlayBadge />
        <AppStoreBadge />
      </div>
    </div>
  );
}
