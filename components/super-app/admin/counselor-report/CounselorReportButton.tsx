'use client';

import { useState } from 'react';
import { HugeiconsIcon } from '@hugeicons/react';
import { Invoice01Icon } from '@hugeicons/core-free-icons';
import { SidePanelShell } from '@/components/modals/SidePanelShell';
import { railIconClass } from '../../RailIconButton';
import { CounselorReportView } from './CounselorReportView';

/* The counselor's "আয়-ব্যয়ের হিসাব": a rail icon just above their profile (owner, 2026-12-08), opening the right panel. */
export function CounselorReportButton({ userId }: { userId: string }) {
  const [isOpen, setIsOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen((open) => !open)}
        title="আয়-ব্যয়ের হিসাব"
        aria-label="আয়-ব্যয়ের হিসাব"
        aria-current={isOpen ? 'page' : undefined}
        className={railIconClass(isOpen)}
      >
        <HugeiconsIcon icon={Invoice01Icon} size={22} strokeWidth={isOpen ? 2 : 1.7} />
      </button>
      {isOpen && (
        <SidePanelShell title="আয়-ব্যয়ের হিসাব" onClose={() => setIsOpen(false)}>
          <CounselorReportView viewerId={userId} />
        </SidePanelShell>
      )}
    </>
  );
}
