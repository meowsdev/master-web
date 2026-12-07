/*
 * Chat photos are shrunk in the browser before upload, so a 2-4 MB camera photo is stored as about 200-400 KB and
 * still looks sharp on any phone or laptop screen:
 * - the long side is cut to 1600 px (more than a chat or a full-screen view needs; a phone photo is 4000 px),
 * - it is saved as WebP (about a third smaller than JPEG at the same look; JPEG where a browser cannot write WebP),
 * - starting at quality 0.82, lower in small steps (never under 0.6) until it is under 400 KB; a very detailed photo
 *   that is still bigger is cut to 1280 px.
 * A photo that is already small stays as it is. Rotation from the camera (EXIF) is applied, so it never shows sideways.
 */
const MAX_SIDE = 1600;
const SMALLER_SIDE = 1280;
const TARGET_BYTES = 400 * 1024;
const START_QUALITY = 0.82;
const MIN_QUALITY = 0.6;

export const CHAT_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

export interface CompressedImage {
  blob: Blob;
  extension: '.webp' | '.jpg' | '.png';
}

const extensionOf = (type: string): CompressedImage['extension'] => (type === 'image/webp' ? '.webp' : type === 'image/png' ? '.png' : '.jpg');

async function loadImage(file: File): Promise<{ source: CanvasImageSource; width: number; height: number; close: () => void }> {
  if (typeof createImageBitmap === 'function') {
    try {
      const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
      return { source: bitmap, width: bitmap.width, height: bitmap.height, close: () => bitmap.close() };
    } catch {
      // Older Safari: no options. Fall back to an <img>, which also follows the camera's rotation.
    }
  }
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    return { source: image, width: image.naturalWidth, height: image.naturalHeight, close: () => URL.revokeObjectURL(url) };
  } catch (error) {
    URL.revokeObjectURL(url);
    throw error;
  }
}

const toBlob = (canvas: HTMLCanvasElement, type: string, quality: number) =>
  new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, quality));

function draw(source: CanvasImageSource, width: number, height: number, maxSide: number, hasWebp: boolean) {
  const scale = Math.min(1, maxSide / Math.max(width, height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(width * scale));
  canvas.height = Math.max(1, Math.round(height * scale));
  const context = canvas.getContext('2d');
  if (!context) throw new Error('canvas');
  // JPEG has no transparency: a transparent PNG gets white behind it instead of black.
  if (!hasWebp) {
    context.fillStyle = '#ffffff';
    context.fillRect(0, 0, canvas.width, canvas.height);
  }
  context.imageSmoothingQuality = 'high';
  context.drawImage(source, 0, 0, canvas.width, canvas.height);
  return canvas;
}

export async function compressImage(file: File): Promise<CompressedImage> {
  const image = await loadImage(file);
  try {
    const isSmallAlready = file.size <= TARGET_BYTES && Math.max(image.width, image.height) <= MAX_SIDE && CHAT_IMAGE_TYPES.includes(file.type);

    // Can this browser write WebP? (Safari before 14 silently writes PNG instead.)
    const probe = await toBlob(draw(image.source, 1, 1, 1, true), 'image/webp', START_QUALITY);
    const hasWebp = probe?.type === 'image/webp';
    const type = hasWebp ? 'image/webp' : 'image/jpeg';

    let best: Blob | null = null;
    for (const side of [MAX_SIDE, SMALLER_SIDE]) {
      const canvas = draw(image.source, image.width, image.height, side, hasWebp);
      for (let quality = START_QUALITY; quality >= MIN_QUALITY - 0.001; quality -= 0.08) {
        const blob = await toBlob(canvas, type, quality);
        if (blob && (!best || blob.size < best.size)) best = blob;
        if (blob && blob.size <= TARGET_BYTES) break;
      }
      if (best && best.size <= TARGET_BYTES) break;
    }

    // Already small, or the shrunk copy came out bigger (rare, e.g. a tiny screenshot): keep the original.
    if (isSmallAlready && (!best || file.size <= best.size)) return { blob: file, extension: extensionOf(file.type) };
    if (!best) throw new Error('compress');
    return { blob: best, extension: extensionOf(best.type) };
  } finally {
    image.close();
  }
}

/**
 * The same shrink for any picture upload (profile photo, service and company pictures, KYC documents), as a File the
 * upload endpoints take. Fails safe: anything that cannot be shrunk (an unknown format, an old browser) is sent as it
 * was, exactly as before.
 */
export async function shrinkImageFile(file: File, baseName = 'image'): Promise<File> {
  if (!CHAT_IMAGE_TYPES.includes(file.type)) return file;
  try {
    const { blob, extension } = await compressImage(file);
    return blob === file ? file : new File([blob], `${baseName}${extension}`, { type: blob.type });
  } catch {
    return file;
  }
}
