'use client';

import { useEffect, useState } from 'react';
import { useImageViewerStore } from '@/store/useImageViewerStore';
import { partnerKycService } from '@/services/partner-kyc.service';
import { useT } from '@/lib/i18n';

/*
 * A private KYC picture (NID side or the partner's photo). It is fetched with the login and shown from memory,
 * so the picture never has a public address; the memory is freed when the picture leaves the screen.
 */
export function KycImage({ fileKey, alt, className = '', zoomable = false }: { fileKey: string; alt: string; className?: string; zoomable?: boolean }) {
  const t = useT();
  const [src, setSrc] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let url: string | null = null;
    let isCurrent = true;
    partnerKycService
      .fileBlob(fileKey)
      .then((blob) => {
        if (!isCurrent) return;
        url = URL.createObjectURL(blob);
        setSrc(url);
      })
      .catch(() => isCurrent && setFailed(true));
    return () => {
      isCurrent = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [fileKey]);

  if (failed) return <div className={`flex items-center justify-center bg-surface text-[12px] font-medium text-muted ${className}`}>{t('The photo could not be loaded')}</div>;
  if (!src) return <div className={`animate-pulse bg-surface ${className}`} />;
  // eslint-disable-next-line @next/next/no-img-element -- an in-memory blob, not a URL Next can optimise
  const picture = <img src={src} alt={alt} className={`object-cover ${className}`} />;
  // Staff reviewing: tap to read the document full screen, with zoom (ImageViewer).
  return zoomable ? (
    <button type="button" onClick={() => useImageViewerStore.getState().open(src, alt)} title={t('View larger')} className="block w-full cursor-zoom-in">
      {picture}
    </button>
  ) : (
    picture
  );
}
