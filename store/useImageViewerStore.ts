import { create } from 'zustand';

interface ImageViewerState {
  image: { src: string; alt: string } | null;
  open: (src: string, alt?: string) => void;
  close: () => void;
}

/** The one full-screen picture viewer of the page (components/ui/ImageViewer.tsx): any picture opens it here. */
export const useImageViewerStore = create<ImageViewerState>((set) => ({
  image: null,
  open: (src, alt = 'Photo') => set({ image: { src, alt } }),
  close: () => set({ image: null }),
}));
