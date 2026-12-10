import { apiClient } from '@/lib/axios';

export type WelcomeSlideKind = 'IMAGE' | 'VIDEO' | 'AUDIO';

/** One slide of the logged-out welcome banner. */
export interface WelcomeSlide {
  id: string;
  kind: WelcomeSlideKind;
  /** An uploaded file (/uploads/welcome-media/...) or, for a VIDEO added from 2026-12-10, a YouTube watch URL. */
  url: string;
  /** AUDIO: the picture shown while it plays. */
  coverUrl: string | null;
  createdAt: string;
}

export const WELCOME_SLIDES_QUERY_KEY = ['welcome-banners'];
export const ADMIN_WELCOME_SLIDES_QUERY_KEY = ['admin-welcome-banners'];
/** Guests see the newest 5; an admin keeps at most 10 (the backend enforces both). */
export const WELCOME_SLIDES_PUBLIC = 5;
export const WELCOME_SLIDES_MAX = 10;
export const WELCOME_SLIDE_MAX_MB: Record<WelcomeSlideKind, number> = { IMAGE: 5, VIDEO: 30, AUDIO: 10 };

/**
 * The YouTube video id in a slide's url, or null when the slide is an uploaded file. The same link shapes the
 * backend accepts (watch?v=, youtu.be, shorts, embed, live), so an old uploaded video keeps playing as a file.
 */
export function youTubeIdOf(url: string): string | null {
  if (!/^https?:\/\//i.test(url)) return null;
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return null;
  }
  const host = parsed.hostname.replace(/^www\./, '').toLowerCase();
  const path = parsed.pathname.split('/').filter(Boolean);
  let id: string | null = null;
  if (host === 'youtu.be') id = path[0] ?? null;
  else if (host === 'youtube.com' || host === 'm.youtube.com' || host === 'youtube-nocookie.com') {
    if (path[0] === 'watch') id = parsed.searchParams.get('v');
    else if (['shorts', 'embed', 'live', 'v'].includes(path[0] ?? '')) id = path[1] ?? null;
  }
  return id && /^[A-Za-z0-9_-]{11}$/.test(id) ? id : null;
}

export const welcomeBannerService = {
  /** Anyone, guests too: newest first, at most 5. */
  list: async () => (await apiClient.get<WelcomeSlide[]>('/welcome-banners')).data,
  /** Admin: every kept slide. */
  listAll: async () => (await apiClient.get<WelcomeSlide[]>('/admin/welcome-banners')).data,
  /** A picture or audio file (audio may carry a cover picture). */
  create: async (file: File, cover?: File | null) => {
    const form = new FormData();
    form.append('file', file);
    if (cover) form.append('cover', cover);
    return (await apiClient.post<WelcomeSlide>('/admin/welcome-banners', form, { headers: { 'Content-Type': 'multipart/form-data' } })).data;
  },
  /** A video slide: a YouTube link, nothing uploaded. */
  createYouTube: async (youtubeUrl: string) => {
    const form = new FormData();
    form.append('youtubeUrl', youtubeUrl);
    return (await apiClient.post<WelcomeSlide>('/admin/welcome-banners', form, { headers: { 'Content-Type': 'multipart/form-data' } })).data;
  },
  remove: async (id: string) => (await apiClient.delete<{ id: string }>(`/admin/welcome-banners/${id}`)).data,
};
