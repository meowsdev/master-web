'use client';

import { useState } from 'react';
import { HugeiconsIcon } from '@hugeicons/react';
import { Invoice01Icon } from '@hugeicons/core-free-icons';
import { SidePanelShell } from '@/components/modals/SidePanelShell';
import { railIconClass } from '../../RailIconButton';
import { CounselorReportView } from './CounselorReportView';
import { useT } from '@/lib/i18n';

/* The counselor's "Income and expenses": a rail icon just above their profile (owner, 2026-12-08), opening the right panel. */
export function CounselorReportButton({ userId }: { userId: string }) {
  const t = useT();
  const [isOpen, setIsOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen((open) => !open)}
        title={t('Income and expenses')}
        aria-label={t('Income and expenses')}
        aria-current={isOpen ? 'page' : undefined}
        className={railIconClass(isOpen)}
      >
        <HugeiconsIcon icon={Invoice01Icon} size={22} strokeWidth={isOpen ? 2 : 1.7} />
      </button>
      {isOpen && (
        <SidePanelShell title={t('Income and expenses')} onClose={() => setIsOpen(false)}>
          <CounselorReportView viewerId={userId} />
        </SidePanelShell>
      )}
    </>
  );
}
