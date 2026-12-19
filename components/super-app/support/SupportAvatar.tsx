import { avatarTone } from '@/lib/avatar-tone';
import { PresenceDot } from '../PresenceDot';

interface SupportAvatarProps {
  name: string;
  photo: string | null;
  sizeClass?: string;
  isLogo?: boolean;
  /**
   * Connected right now. Left out means "do not say": no dot at all, which is every place that does not know,
   * such as a staff list or a name with no account behind it.
   */
  isOnline?: boolean;
}

/* Round photo, or the first letter of the name on a brand colour (the same one for the same name) until they have a photo. A logo fills the circle the same way a photo does. */
export function SupportAvatar({ name, photo, sizeClass = 'size-[44px]', isOnline }: SupportAvatarProps) {
  const circle = photo ? (
    // eslint-disable-next-line @next/next/no-img-element -- photo URLs come from arbitrary upload hosts
    <img src={photo} alt="" className={`${sizeClass} shrink-0 rounded-full object-cover`} />
  ) : (
    <span className={`${sizeClass} flex shrink-0 items-center justify-center rounded-full text-[18px] font-semibold ${avatarTone(name)}`}>
      {(name || '?').charAt(0).toUpperCase()}
    </span>
  );

  // Nothing is wrapped unless a dot is asked for, so every other caller's layout stays exactly as it was.
  if (isOnline === undefined) return circle;
  return (
    <span className="relative shrink-0">
      {circle}
      <span className="absolute bottom-0 right-0">
        <PresenceDot isOnline={isOnline} />
      </span>
    </span>
  );
}
