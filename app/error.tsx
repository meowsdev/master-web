'use client';

import { useEffect } from 'react';
import { RefreshCw, TriangleAlert } from 'lucide-react';
import StatusPage, {
  StatusHomeLink,
  primaryBtn,
} from '@/components/shared/StatusPage';
import { useT } from '@/lib/i18n';

export default function Error({
  error,
  retry,
}: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  const t = useT();

  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <StatusPage
      icon={TriangleAlert}
      title="Something went wrong"
      description="Please try again, or go back home."
      footnote={error.digest ? `${t('Reference:')} ${error.digest}` : undefined}
      actions={
        <>
          <button type="button" onClick={() => retry()} className={primaryBtn}>
            <RefreshCw className="h-4 w-4" aria-hidden /> {t('Try again')}
          </button>
          <StatusHomeLink label="Home" variant="secondary" />
        </>
      }
    />
  );
}
