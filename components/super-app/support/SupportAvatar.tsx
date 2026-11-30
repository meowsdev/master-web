/* Round photo, or the first letter of the name on a mint circle until they have a photo. A logo is shown whole (not cut off). */
export function SupportAvatar({ name, photo, sizeClass = 'size-[44px]', isLogo = false }: { name: string; photo: string | null; sizeClass?: string; isLogo?: boolean }) {
  if (photo) {
    // eslint-disable-next-line @next/next/no-img-element -- photo URLs come from arbitrary upload hosts
    return <img src={photo} alt="" className={`${sizeClass} shrink-0 rounded-full ${isLogo ? 'bg-surface object-contain p-[3px]' : 'object-cover'}`} />;
  }
  return (
    <span className={`${sizeClass} flex shrink-0 items-center justify-center rounded-full bg-secondary text-[18px] font-semibold text-ink`}>
      {(name || '?').charAt(0).toUpperCase()}
    </span>
  );
}
