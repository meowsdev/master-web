/** How many `avatar-tone-N` classes app/globals.css defines. */
const TONES = 7;

/**
 * The background (and text colour) of an avatar without a photo: one of the supeer.app brand colours, picked from the
 * person's id or name, so the same person always gets the same colour and a list never looks one-coloured.
 */
export function avatarTone(seed: string | null | undefined): string {
  const text = seed || '?';
  let hash = 0;
  for (let index = 0; index < text.length; index += 1) hash = (hash * 31 + text.charCodeAt(index)) | 0;
  return `avatar-tone-${Math.abs(hash) % TONES}`;
}
