import { apiClient } from '@/lib/axios';

export type WelcomeSlideKind = 'IMAGE' | 'VIDEO' | 'AUDIO';

/** One slide of the logged-out welcome banner. */
export interface WelcomeSlide {
  id: string;
  kind: WelcomeSlideKind;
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

export const welcomeBannerService = {
  /** Anyone, guests too: newest first, at most 5. */
  list: async () => (await apiClient.get<WelcomeSlide[]>('/welcome-banners')).data,
  /** Admin: every kept slide. */
  listAll: async () => (await apiClient.get<WelcomeSlide[]>('/admin/welcome-banners')).data,
  create: async (file: File, cover?: File | null) => {
    const form = new FormData();
    form.append('file', file);
    if (cover) form.append('cover', cover);
    return (await apiClient.post<WelcomeSlide>('/admin/welcome-banners', form, { headers: { 'Content-Type': 'multipart/form-data' } })).data;
  },
  remove: async (id: string) => (await apiClient.delete<{ id: string }>(`/admin/welcome-banners/${id}`)).data,
};
