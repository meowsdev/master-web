'use client';

import { useMutation } from '@tanstack/react-query';
import { translate, useT } from '@/lib/i18n';
import { toast } from 'sonner';
import { HugeiconsIcon } from '@hugeicons/react';
import { Camera01Icon, IdentityCardIcon } from '@hugeicons/core-free-icons';
import { setProfilePhotoIfNone } from '@/lib/profile-photo';
import { KycImage } from './KycImage';
import { apiErrorMessage } from '@/lib/api-error';
import { KycUpload } from './kyc-draft';

/* One private picture: tap to choose, it uploads at once and shows from the server. */
export function DocumentUpload({ label, fileKey, onUploaded, isPhoto = false, isMine = false, upload: uploadFile }: { label: string; fileKey: string; onUploaded: (key: string) => void; isPhoto?: boolean; isMine?: boolean; upload: KycUpload }) {
  const t = useT();
  const upload = useMutation({
    mutationFn: async (file: File) => {
      const result = await uploadFile(file);
      // Their own face: it becomes the profile picture too, when the account has none. Never when an admin fills
      // the form in for someone else, or the admin's own picture would be the one set.
      if (isPhoto && isMine) {
        try {
          await setProfilePhotoIfNone(file);
        } catch {
          // The verification matters more than the avatar: a failure here is not worth an error.
        }
      }
      return result;
    },
    onSuccess: (result) => onUploaded(result.key),
    onError: (error) => toast.error(apiErrorMessage(error, translate('The photo was not uploaded.'))),
  });

  return (
    <label className="flex cursor-pointer flex-col items-center gap-[6px]">
      <span className={`relative flex aspect-[4/3] w-full items-center justify-center overflow-hidden rounded-[10px] border ${fileKey ? 'border-primary' : 'border-dashed border-chip'} bg-surface`}>
        {fileKey ? <KycImage key={fileKey} fileKey={fileKey} alt={t(label)} className="size-full" /> : <HugeiconsIcon icon={isPhoto ? Camera01Icon : IdentityCardIcon} size={26} className="text-muted" />}
        {upload.isPending && <span className="absolute inset-0 flex items-center justify-center bg-white/70 text-[12px] font-semibold text-ink">{t('Uploading...')}</span>}
      </span>
      <span className="text-center text-[12px] font-semibold text-ink">{fileKey ? `${t(label)} ✓` : t(label)}</span>
      <input
        type="file"
        accept="image/jpeg,image/png,image/webp"
        capture={isPhoto ? 'user' : undefined}
        className="hidden"
        disabled={upload.isPending}
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = '';
          if (!file) return;
          // Shrunk before upload (lib/image-compress), so a camera photo of up to 20MB is fine.
          if (file.size > 20 * 1024 * 1024) {
            toast.error(translate('The photo has to be under 20MB.'));
            return;
          }
          upload.mutate(file);
        }}
      />
    </label>
  );
}
