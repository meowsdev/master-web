import { useState } from 'react';
import { avatarTone } from '@/lib/avatar-tone';

/**
 * Any person's round picture: their photo, or their initial on their own brand colour when there is none (or when
 * the link does not load). `ClientAvatar`, `OrderAvatar` and `SupportAvatar` stay as they are: this is the one for a
 * person who is only a name and a photo URL, such as the writer of a review.
 */
export function PersonAvatar({
  name,
  photoUrl,
  seed,
  sizeClass = 'size-[40px]',
  textClass = 'text-[16px]',
}: {
  name: string;
  photoUrl?: string | null;
  /** What picks the colour; the name when nothing steadier is at hand. */
  seed?: string | null;
  sizeClass?: string;
  textClass?: string;
}) {
  const [hasFailed, setHasFailed] = useState(false);
  const showPhoto = Boolean(photoUrl) && !hasFailed;
  return (
    <span className={`flex ${sizeClass} shrink-0 items-center justify-center overflow-hidden rounded-full font-semibold ${textClass} ${avatarTone(seed ?? name)}`}>
      {showPhoto ? (
        // eslint-disable-next-line @next/next/no-img-element -- photo URLs come from arbitrary upload hosts
        <img src={photoUrl as string} alt="" onError={() => setHasFailed(true)} className="size-full object-cover" />
      ) : (
        (name || '?').charAt(0).toUpperCase()
      )}
    </span>
  );
}
