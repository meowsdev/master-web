'use client';

import { SidePanelShell } from '@/components/modals/SidePanelShell';
import { useStaffPermissions } from '@/hooks/useStaffPermissions';
import { useAdminPartnerLevel, useLevelTargets, useSetLevelTargets, useSetPartnerLevel } from '@/hooks/usePartnerLevelAdmin';
import { useOrderPanelStore } from '@/store/useOrderPanelStore';
import { LEVEL_REVIEW_WINDOW_DAYS } from '../../partner/earnings/earnings-format';
import { LevelTargetCards, LevelView } from '../../partner/earnings/LevelTab';

import { LoadingState } from '@/components/ui/BrandLoader';
import { useT } from '@/lib/i18n';
const secondaryButton = 'h-[40px] cursor-pointer rounded-[10px] border border-chip bg-white px-[16px] text-[14px] font-semibold text-ink hover:bg-surface';

/* The global level targets: one table for every partner, in the Level page's cards. Only an admin edits. */
export function LevelTargetsPanel({ adminId, onClose }: { adminId: string; onClose: () => void }) {
  const t = useT();
  const { canManageLevels } = useStaffPermissions();
  const { data: table, isLoading, isError } = useLevelTargets(adminId);
  const save = useSetLevelTargets(adminId);

  return (
    <SidePanelShell title={t('Level targets')} onClose={onClose}>
      <p className="mb-[14px] text-[13px] font-medium leading-relaxed text-muted">
        These targets apply to every partner. All six conditions must be met to reach a level. After a change, the next review (or pressing &quot;Work it out now&quot;) works out everyone&apos;s level against the new targets.
      </p>
      {isLoading && <LoadingState />}
      {isError && <p className="text-[14px] font-medium text-[#d64545]">{t('The targets could not be loaded.')}</p>}
      {table && (
        <LevelTargetCards
          table={table}
          windowDays={LEVEL_REVIEW_WINDOW_DAYS}
          canEdit={canManageLevels}
          isSaving={save.isPending}
          onSave={(metric, values, done) => save.mutate({ metric, values }, { onSuccess: done })}
        />
      )}
    </SidePanelShell>
  );
}

/* One partner's Level page from the Levels tab: the page they see, with "Edit level" for an admin. */
export function PartnerLevelPanel({ adminId, partnerUserId, onClose }: { adminId: string; partnerUserId: string; onClose: () => void }) {
  const t = useT();
  const { canManageLevels, canViewMemberDetails } = useStaffPermissions();
  const openPanel = useOrderPanelStore((state) => state.open);
  const { data, isLoading, isError } = useAdminPartnerLevel(adminId, partnerUserId, true);
  const setLevel = useSetPartnerLevel(adminId, partnerUserId);

  return (
    <SidePanelShell title={t('Partner level')} onClose={onClose}>
      {isLoading && <LoadingState />}
      {isError && <p className="text-[14px] font-medium text-[#d64545]">{t('The level could not be loaded.')}</p>}
      {data && (
        <LevelView
          data={data}
          admin={canManageLevels ? { onSetLevel: (body, done) => setLevel.mutate(body, { onSuccess: done }), isSavingLevel: setLevel.isPending } : undefined}
        />
      )}
      {canViewMemberDetails && (
        <button type="button" onClick={() => openPanel(partnerUserId, 'adminMember')} className={`${secondaryButton} mb-[16px] w-full`}>
          See all the partner&apos;s details
        </button>
      )}
    </SidePanelShell>
  );
}
