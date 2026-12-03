import { avatarTone } from '@/lib/avatar-tone';

/* Round photo, or the first letter of the name on a brand colour (the same one for the same name) until they have a photo. A logo fills the circle the same way a photo does. */
export function SupportAvatar({ name, photo, sizeClass = 'size-[44px]' }: { name: string; photo: string | null; sizeClass?: string; isLogo?: boolean }) {
  if (photo) {
    // eslint-disable-next-line @next/next/no-img-element -- photo URLs come from arbitrary upload hosts
    return <img src={photo} alt="" className={`${sizeClass} shrink-0 rounded-full object-cover`} />;
  }
  return (
    <span className={`${sizeClass} flex shrink-0 items-center justify-center rounded-full text-[18px] font-semibold ${avatarTone(name)}`}>
      {(name || '?').charAt(0).toUpperCase()}
    </span>
  );
}
