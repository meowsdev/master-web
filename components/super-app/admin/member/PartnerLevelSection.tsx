'use client';

import { useState } from 'react';
import { HugeiconsIcon } from '@hugeicons/react';
import { ArrowDown01Icon, ArrowUp01Icon } from '@hugeicons/core-free-icons';
import { useAdminPartnerLevel, useSetPartnerLevel } from '@/hooks/usePartnerLevelAdmin';
import { LevelView } from '../../partner/earnings/LevelTab';
import { LEVEL_LABEL } from '../../partner/earnings/earnings-format';
import type { PartnerLevel } from '@/types/partner-earnings.types';
import { Section } from './MemberParts';

import { LoadingState } from '@/components/ui/BrandLoader';
/*
 * A partner's Level page inside their details panel: the very page the partner sees (LevelView). Staff with
 * member details can open it; an admin (canManageLevels) can also give this partner a level. The targets are
 * global, edited in the Levels tab.
 */
export function PartnerLevelSection({ adminId, partnerUserId, level, canEdit }: { adminId: string; partnerUserId: string; level: string; canEdit: boolean }) {
  const [isOpen, setIsOpen] = useState(false);
  const { data, isLoading, isError } = useAdminPartnerLevel(adminId, partnerUserId, isOpen);
  const setLevel = useSetPartnerLevel(adminId, partnerUserId);

  return (
    <Section title="Level">
      <button
        type="button"
        onClick={() => setIsOpen((open) => !open)}
        aria-expanded={isOpen}
        className="flex w-full cursor-pointer items-center justify-between rounded-[10px] bg-surface px-[12px] py-[10px] text-[14px] font-semibold text-ink hover:bg-secondary/40"
      >
        {LEVEL_LABEL[level as PartnerLevel] ?? level}
        <span className="flex items-center gap-[4px] text-[13px] text-primary">
          {isOpen ? 'Close' : canEdit ? 'View and edit' : 'See the details'}
          <HugeiconsIcon icon={isOpen ? ArrowUp01Icon : ArrowDown01Icon} size={16} />
        </span>
      </button>

      {isOpen && (
        <div className="mt-[16px]">
          {isLoading && <LoadingState />}
          {isError && <p className="text-[14px] font-medium text-[#d64545]">The level could not be loaded.</p>}
          {data && (
            <LevelView
              data={data}
              admin={
                canEdit
                  ? {
                      onSetLevel: (body, done) => setLevel.mutate(body, { onSuccess: done }),
                      isSavingLevel: setLevel.isPending,
                    }
                  : undefined
              }
            />
          )}
        </div>
      )}
    </Section>
  );
}
