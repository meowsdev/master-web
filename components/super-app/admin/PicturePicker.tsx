'use client';

import { useRef, useState } from 'react';
import { translate, useT } from '@/lib/i18n';
import { Skeleton } from '@/components/ui/Skeleton';
import { toast } from 'sonner';
import { adminService } from '@/services/admin.service';
import { apiErrorMessage } from '@/lib/api-error';

const isImageSource = (value: string) => /^(https?:)?\//.test(value);

/**
 * The shape the picture is shown in, which is the shape it is used in, so the admin sees the real thing:
 * - circle: the 120px round picture of a main service or a package.
 * - card: a small 4:3 thumbnail, for a form that sits in a card's place.
 * - square: a 96px rounded square, for the browser tab's icon.
 * - wide: 1200x630, the shape every link-share card is cut to.
 */
const SHAPES = {
  circle: { wrap: 'flex flex-col items-center gap-[8px] pt-[22px]', frame: 'size-[120px] rounded-full text-[44px]', skeleton: 'rounded-full', isSmall: false },
  card: { wrap: 'flex flex-col gap-[4px]', frame: 'aspect-[4/3] w-full rounded-[8px]', skeleton: '', isSmall: true },
  square: { wrap: 'flex flex-col items-start gap-[4px]', frame: 'size-[96px] rounded-[12px]', skeleton: '', isSmall: true },
  wide: { wrap: 'flex flex-col gap-[4px]', frame: 'aspect-[1200/630] w-full rounded-[10px]', skeleton: '', isSmall: true },
} as const;

interface PicturePickerProps {
  /** The stored picture: a link, an old emoji, or empty. */
  value: string;
  onChange: (value: string) => void;
  /** Which shape to show it in; see SHAPES above. 'circle' is the default. */
  shape?: keyof typeof SHAPES;
  /**
   * The picture this thing falls back to when it has none of its own (an option falls back to its package). Shown
   * in the empty state, with a line saying where it comes from, so removing your own picture is not a blank.
   */
  inherited?: string | null;
  /** Names the owner of the inherited picture, for that line: "Using the package picture". */
  inheritedFrom?: string;
}

/*
 * The picture of a service, a package or one of its options, like the profile photo: pressing it uploads an image,
 * which then fills it; empty, it is a pulsing skeleton, never a stand-in camera (owner, 2026-12-17). Pictures saved
 * before (old icons included) keep showing as they are.
 */
export function PicturePicker({ value, onChange, shape = 'circle', inherited, inheritedFrom }: PicturePickerProps) {
  const t = useT();
  const fileInput = useRef<HTMLInputElement>(null);
  const [isBusy, setIsBusy] = useState(false);
  const look = SHAPES[shape];
  // Nothing of its own: show what it will actually use, so the admin sees the real card.
  const shown = value || inherited || '';
  const isInherited = !value && Boolean(inherited);

  const upload = async (file: File) => {
    setIsBusy(true);
    try {
      onChange(await adminService.uploadServicePicture(file));
    } catch (error) {
      toast.error(apiErrorMessage(error, translate('The picture could not be saved')));
    } finally {
      setIsBusy(false);
    }
  };

  return (
    <div className={look.wrap}>
      <button
        type="button"
        disabled={isBusy}
        onClick={() => fileInput.current?.click()}
        aria-label={value ? t('Change picture') : t('Upload picture')}
        className={`relative flex shrink-0 cursor-pointer items-center justify-center overflow-hidden bg-surface disabled:cursor-wait ${look.frame}`}
      >
        {shown && isImageSource(shown) ? (
          // eslint-disable-next-line @next/next/no-img-element -- picture links come from the backend's uploads or any host
          <img src={shown} alt="" className="size-full object-cover" />
        ) : shown ? (
          <span aria-hidden>{shown}</span>
        ) : (
          <Skeleton className={`size-full ${look.skeleton}`} />
        )}
        {isBusy && <span className="absolute inset-0 flex items-center justify-center bg-ink/40 text-[13px] font-semibold text-white">{t('Uploading...')}</span>}
      </button>

      {isInherited ? (
        <p className="text-[12px] font-medium text-muted">{`Using the ${inheritedFrom ?? 'parent'} picture. Tap to use its own.`}</p>
      ) : (
        value && (
          <button
            type="button"
            disabled={isBusy}
            onClick={() => onChange('')}
            className={`cursor-pointer font-semibold text-[#d64545] disabled:cursor-not-allowed disabled:opacity-50 ${look.isSmall ? 'self-start text-[12px]' : 'text-[13px]'}`}
          >
            {inherited ? `${t('Use the')} ${inheritedFrom ?? t('parent')} ${t('picture')}` : t('Remove picture')}
          </button>
        )
      )}

      <input
        ref={fileInput}
        type="file"
        accept=".jpg,.jpeg,.png,.webp"
        hidden
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = '';
          if (file) void upload(file);
        }}
      />
    </div>
  );
}
