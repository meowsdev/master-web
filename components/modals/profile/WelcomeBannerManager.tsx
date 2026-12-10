'use client';

import { useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { HugeiconsIcon } from '@hugeicons/react';
import { Add01Icon, Delete02Icon, MusicNote01Icon, YoutubeIcon } from '@hugeicons/core-free-icons';
import { compressImage } from '@/lib/image-compress';
import { uploadedFileSrc } from '@/lib/voice-message';
import { LoadingState } from '@/components/ui/BrandLoader';
import {
  ADMIN_WELCOME_SLIDES_QUERY_KEY,
  WELCOME_SLIDE_MAX_MB,
  WELCOME_SLIDES_MAX,
  WELCOME_SLIDES_PUBLIC,
  WELCOME_SLIDES_QUERY_KEY,
  WelcomeSlide,
  WelcomeSlideKind,
  welcomeBannerService,
  youTubeIdOf,
} from '@/services/welcome-banner.service';

const secondaryButtonClass =
  'flex h-[40px] shrink-0 cursor-pointer items-center justify-center gap-[6px] whitespace-nowrap rounded-[10px] border border-chip bg-white px-[14px] text-[14px] font-semibold text-ink transition-colors hover:bg-surface disabled:cursor-not-allowed disabled:opacity-50';
const KIND_LABEL: Record<WelcomeSlideKind, string> = { IMAGE: 'ছবি', VIDEO: 'ভিডিও', AUDIO: 'অডিও' };

const errorMessage = (err: unknown, fallback: string) => {
  const apiMessage = (err as { response?: { data?: { message?: string | string[] } } })?.response?.data?.message;
  return (Array.isArray(apiMessage) ? apiMessage[0] : apiMessage) || fallback;
};
const kindOf = (file: File): WelcomeSlideKind | null => (file.type.startsWith('image/') ? 'IMAGE' : file.type.startsWith('video/') ? 'VIDEO' : file.type.startsWith('audio/') ? 'AUDIO' : null);
/** YouTube's own still for a video, so an admin sees which video a link is. */
const youTubeThumb = (id: string) => `https://img.youtube.com/vi/${id}/hqdefault.jpg`;

/** A picture is shrunk in the browser first (like chat photos); a failed shrink sends the original. */
async function shrunk(file: File): Promise<File> {
  try {
    const { blob, extension } = await compressImage(file);
    return new File([blob], `banner${extension}`, { type: blob.type });
  } catch {
    return file;
  }
}

/*
 * Admin, in the company profile editor: the slides of the logged-out welcome banner. A picture or audio is uploaded
 * (audio may carry a cover picture); a video is a YouTube link, never an upload (owner, 2026-12-10). Up to 10 kept,
 * the newest 5 shown to visitors. A slide is added or deleted at once.
 */
export function WelcomeBannerManager() {
  const queryClient = useQueryClient();
  const { data: slides = [], isLoading } = useQuery({ queryKey: ADMIN_WELCOME_SLIDES_QUERY_KEY, queryFn: welcomeBannerService.listAll });
  const fileRef = useRef<HTMLInputElement>(null);
  const coverRef = useRef<HTMLInputElement>(null);
  const [pendingAudio, setPendingAudio] = useState<File | null>(null);
  const [cover, setCover] = useState<File | null>(null);
  const [youtubeLink, setYoutubeLink] = useState<string | null>(null);
  const isFull = slides.length >= WELCOME_SLIDES_MAX;

  const refresh = () => {
    void queryClient.invalidateQueries({ queryKey: ADMIN_WELCOME_SLIDES_QUERY_KEY });
    void queryClient.invalidateQueries({ queryKey: WELCOME_SLIDES_QUERY_KEY });
  };
  const add = useMutation({
    mutationFn: async ({ file, coverFile }: { file: File; coverFile?: File | null }) =>
      welcomeBannerService.create(kindOf(file) === 'IMAGE' ? await shrunk(file) : file, coverFile ? await shrunk(coverFile) : null),
    onSuccess: () => {
      toast.success('ব্যানারে যোগ হয়েছে');
      setPendingAudio(null);
      setCover(null);
      refresh();
    },
    onError: (err) => toast.error(errorMessage(err, 'যোগ করা যায়নি')),
  });
  const addVideo = useMutation({
    mutationFn: welcomeBannerService.createYouTube,
    onSuccess: () => {
      toast.success('ভিডিও যোগ হয়েছে');
      setYoutubeLink(null);
      refresh();
    },
    onError: (err) => toast.error(errorMessage(err, 'যোগ করা যায়নি')),
  });
  const remove = useMutation({
    mutationFn: welcomeBannerService.remove,
    onSuccess: () => {
      toast.success('মুছে ফেলা হয়েছে');
      refresh();
    },
    onError: (err) => toast.error(errorMessage(err, 'মুছা যায়নি')),
  });

  const choose = (file: File | undefined) => {
    if (!file) return;
    const kind = kindOf(file);
    if (kind === 'VIDEO') return toast.error('ভিডিও আপলোড নয়, YouTube লিংক দিন');
    if (!kind) return toast.error('শুধু ছবি বা অডিও দেওয়া যাবে');
    if (file.size > WELCOME_SLIDE_MAX_MB[kind] * 1024 * 1024) return toast.error(`${KIND_LABEL[kind]} সর্বোচ্চ ${WELCOME_SLIDE_MAX_MB[kind]} MB হতে পারে`);
    // Audio waits for an optional cover picture; a picture or video goes up at once.
    if (kind === 'AUDIO') setPendingAudio(file);
    else add.mutate({ file });
  };

  const confirmRemove = (slide: WelcomeSlide) => {
    if (window.confirm(`এই ${KIND_LABEL[slide.kind]}টা ব্যানার থেকে মুছবেন?`)) remove.mutate(slide.id);
  };

  return (
    <section className="flex w-full flex-col gap-[12px] border-t border-line pt-[24px]">
      <div className="flex items-center justify-between gap-[8px]">
        <div className="flex flex-col">
          <h3 className="text-[16px] font-semibold text-ink">লগইনের আগের ব্যানার</h3>
          <span className="text-[12px] font-medium text-muted">
            ছবি, অডিও বা YouTube ভিডিও। সর্বোচ্চ {WELCOME_SLIDES_MAX}টা রাখা যায়, নতুন {WELCOME_SLIDES_PUBLIC}টা দর্শকরা দেখেন।
          </span>
        </div>
        {!pendingAudio && youtubeLink === null && (
          <div className="flex shrink-0 items-center gap-[8px]">
            <button type="button" disabled={isFull || addVideo.isPending} onClick={() => setYoutubeLink('')} className={secondaryButtonClass} title="YouTube ভিডিও লিংক">
              <HugeiconsIcon icon={YoutubeIcon} size={18} strokeWidth={2} />
              ভিডিও লিংক
            </button>
            <button type="button" disabled={isFull || add.isPending} onClick={() => fileRef.current?.click()} className={secondaryButtonClass}>
              <HugeiconsIcon icon={Add01Icon} size={18} strokeWidth={2} />
              {add.isPending ? 'আপলোড হচ্ছে...' : 'যোগ করুন'}
            </button>
          </div>
        )}
      </div>
      <input
        ref={fileRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,audio/mpeg,audio/mp4,audio/x-m4a,audio/ogg,audio/wav,audio/webm"
        className="hidden"
        onChange={(event) => {
          choose(event.target.files?.[0]);
          event.target.value = '';
        }}
      />
      {isFull && <p className="text-[12px] font-medium text-[#b7791f]">{WELCOME_SLIDES_MAX}টা হয়ে গেছে। নতুন দিতে একটা পুরোনো মুছুন।</p>}
      <p className="text-[11px] font-medium text-muted/80">
        ছবি {WELCOME_SLIDE_MAX_MB.IMAGE} MB, অডিও {WELCOME_SLIDE_MAX_MB.AUDIO} MB পর্যন্ত; ভিডিও আপলোড নয়, YouTube লিংক। ব্যানার বর্গাকার (500×500), তাই মাঝের অংশ দেখা যায়; বামে স্টোর বাটন থাকে।
      </p>
      <p className="text-[11px] font-medium text-muted/80">
        YouTube ভিডিও মিউট অবস্থায় নিজে থেকে চলে; ভিডিও শেষ হলেই পরের স্লাইডে যায় (যত মিনিটের ভিডিও, তত সময় থাকে)। ছবি 4 সেকেন্ড পরপর বদলায়।
      </p>

      {youtubeLink !== null && (
        <div className="rounded-[12px] border border-line bg-surface p-[12px]">
          <p className="text-[13px] font-semibold text-ink">YouTube ভিডিওর লিংক</p>
          <p className="mt-[2px] text-[12px] font-medium text-muted">যেমন: https://www.youtube.com/watch?v=... বা https://youtu.be/...</p>
          <input
            type="url"
            value={youtubeLink}
            autoFocus
            onChange={(event) => setYoutubeLink(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter' && youtubeLink.trim() && !addVideo.isPending) addVideo.mutate(youtubeLink.trim());
            }}
            placeholder="https://youtu.be/..."
            className="mt-[10px] h-[40px] w-full rounded-[10px] border border-chip bg-white px-[12px] text-[14px] text-ink outline-none placeholder:text-faint focus:border-primary"
          />
          {youtubeLink.trim() !== '' && youTubeIdOf(youtubeLink.trim()) === null && <p className="mt-[6px] text-[12px] font-medium text-[#d64545]">এটা YouTube ভিডিওর লিংক মনে হচ্ছে না।</p>}
          <div className="mt-[10px] flex flex-wrap gap-[8px]">
            <button
              type="button"
              disabled={addVideo.isPending || youTubeIdOf(youtubeLink.trim()) === null}
              onClick={() => addVideo.mutate(youtubeLink.trim())}
              className="h-[40px] cursor-pointer rounded-[10px] bg-primary px-[16px] text-[14px] font-semibold text-white hover:bg-primary/90 disabled:bg-primary-disabled"
            >
              {addVideo.isPending ? 'যোগ হচ্ছে...' : 'যোগ করুন'}
            </button>
            <button type="button" disabled={addVideo.isPending} onClick={() => setYoutubeLink(null)} className={secondaryButtonClass}>
              বাদ দিন
            </button>
          </div>
        </div>
      )}

      {pendingAudio && (
        <div className="rounded-[12px] border border-line bg-surface p-[12px]">
          <p className="truncate text-[13px] font-semibold text-ink">অডিও: {pendingAudio.name}</p>
          <p className="mt-[2px] text-[12px] font-medium text-muted">চাইলে একটা কভার ছবি দিন; অডিও চলার সময় এটা দেখাবে।</p>
          <input ref={coverRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={(event) => setCover(event.target.files?.[0] ?? null)} />
          <div className="mt-[10px] flex flex-wrap gap-[8px]">
            <button type="button" onClick={() => coverRef.current?.click()} className={secondaryButtonClass}>
              {cover ? `কভার: ${cover.name.slice(0, 18)}` : 'কভার ছবি বাছুন'}
            </button>
            <button type="button" disabled={add.isPending} onClick={() => add.mutate({ file: pendingAudio, coverFile: cover })} className="h-[40px] cursor-pointer rounded-[10px] bg-primary px-[16px] text-[14px] font-semibold text-white hover:bg-primary/90 disabled:bg-primary-disabled">
              {add.isPending ? 'আপলোড হচ্ছে...' : 'আপলোড করুন'}
            </button>
            <button
              type="button"
              disabled={add.isPending}
              onClick={() => {
                setPendingAudio(null);
                setCover(null);
              }}
              className={secondaryButtonClass}
            >
              বাদ দিন
            </button>
          </div>
        </div>
      )}

      {isLoading && <LoadingState />}
      {!isLoading && slides.length === 0 && <p className="text-[13px] font-medium text-muted">এখনো কিছু নেই; দর্শকরা আগের ছবিটাই দেখছেন।</p>}
      <ul className="grid grid-cols-2 gap-[10px]">
        {slides.map((slide, position) => {
          const isShown = position < WELCOME_SLIDES_PUBLIC;
          const youTubeId = slide.kind === 'VIDEO' ? youTubeIdOf(slide.url) : null;
          const picture = slide.kind === 'IMAGE' ? slide.url : slide.coverUrl;
          return (
            <li key={slide.id} className="overflow-hidden rounded-[12px] border border-line bg-white">
              <div className="relative aspect-square bg-surface">
                {youTubeId ? (
                  <a href={slide.url} target="_blank" rel="noreferrer" className="block size-full" title="YouTube-এ দেখুন">
                    {/* eslint-disable-next-line @next/next/no-img-element -- YouTube's own still */}
                    <img src={youTubeThumb(youTubeId)} alt="" className="size-full object-cover" />
                    <span className="absolute inset-0 flex items-center justify-center text-white drop-shadow">
                      <HugeiconsIcon icon={YoutubeIcon} size={40} />
                    </span>
                  </a>
                ) : slide.kind === 'VIDEO' ? (
                  <video src={uploadedFileSrc(slide.url)} muted playsInline preload="metadata" controls className="size-full object-cover" />
                ) : picture ? (
                  // eslint-disable-next-line @next/next/no-img-element -- banner files come from the backend's uploads folder
                  <img src={uploadedFileSrc(picture)} alt="" className="size-full object-cover" />
                ) : (
                  <div className="flex size-full items-center justify-center text-muted">
                    <HugeiconsIcon icon={MusicNote01Icon} size={40} />
                  </div>
                )}
                <span className={`absolute left-[8px] top-[8px] rounded-full px-[8px] py-[2px] text-[11px] font-semibold ${isShown ? 'bg-primary text-white' : 'bg-white text-muted'}`}>
                  {isShown ? 'দেখানো হচ্ছে' : 'লুকানো'}
                </span>
              </div>
              {slide.kind === 'AUDIO' && <audio src={uploadedFileSrc(slide.url)} controls preload="none" className="w-full" />}
              <div className="flex items-center justify-between px-[10px] py-[6px]">
                <span className="text-[12px] font-semibold text-muted">
                  {KIND_LABEL[slide.kind]} · {new Date(slide.createdAt).toLocaleDateString('bn-BD-u-nu-latn', { day: 'numeric', month: 'short' })}
                </span>
                <button type="button" disabled={remove.isPending} onClick={() => confirmRemove(slide)} aria-label="Delete" className="cursor-pointer text-muted hover:text-[#d64545] disabled:opacity-50">
                  <HugeiconsIcon icon={Delete02Icon} size={18} />
                </button>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
