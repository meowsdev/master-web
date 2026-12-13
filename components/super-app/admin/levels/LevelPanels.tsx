'use client';

import { SidePanelShell } from '@/components/modals/SidePanelShell';
import { useStaffPermissions } from '@/hooks/useStaffPermissions';
import { useAdminPartnerLevel, useLevelTargets, useSetLevelTargets, useSetPartnerLevel } from '@/hooks/usePartnerLevelAdmin';
import { useOrderPanelStore } from '@/store/useOrderPanelStore';
import { LEVEL_REVIEW_WINDOW_DAYS } from '../../partner/earnings/earnings-format';
import { LevelTargetCards, LevelView } from '../../partner/earnings/LevelTab';

import { LoadingState } from '@/components/ui/BrandLoader';
const secondaryButton = 'h-[40px] cursor-pointer rounded-[10px] border border-chip bg-white px-[16px] text-[14px] font-semibold text-ink hover:bg-surface';

/* The global level targets: one table for every partner, in the Level page's cards. Only an admin edits. */
export function LevelTargetsPanel({ adminId, onClose }: { adminId: string; onClose: () => void }) {
  const { canManageLevels } = useStaffPermissions();
  const { data: table, isLoading, isError } = useLevelTargets(adminId);
  const save = useSetLevelTargets(adminId);

  return (
    <SidePanelShell title="Level targets" onClose={onClose}>
      <p className="mb-[14px] text-[13px] font-medium leading-relaxed text-muted">
<<<<<<< Updated upstream
        এই টার্গেট সব পার্টনারের জন্য। কোনো লেভেলে যেতে ছয়টা শর্তই পূরণ করতে হয়। বদলালে পরবর্তী মূল্যায়নে (বা &quot;এখনই হিসাব করুন&quot; চাপলে) নতুন টার্গেট দিয়ে সবার লেভেল হিসাব হবে।
=======
        These targets apply to every partner. All six conditions must be met to reach a level. After a change, the next review (or pressing &quot;Work it out now&quot;) works out everyone&apos;s level against the new targets.
>>>>>>> Stashed changes
      </p>
      {isLoading && <LoadingState />}
      {isError && <p className="text-[14px] font-medium text-[#d64545]">The targets could not be loaded.</p>}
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
  const { canManageLevels, canViewMemberDetails } = useStaffPermissions();
  const openPanel = useOrderPanelStore((state) => state.open);
  const { data, isLoading, isError } = useAdminPartnerLevel(adminId, partnerUserId, true);
  const setLevel = useSetPartnerLevel(adminId, partnerUserId);

  return (
<<<<<<< Updated upstream
    <SidePanelShell title="পার্টনারের লেভেল" onClose={onClose}>
=======
    <SidePanelShell title="Partner level" onClose={onClose}>
>>>>>>> Stashed changes
      {isLoading && <LoadingState />}
      {isError && <p className="text-[14px] font-medium text-[#d64545]">The level could not be loaded.</p>}
      {data && (
        <LevelView
          data={data}
          admin={canManageLevels ? { onSetLevel: (body, done) => setLevel.mutate(body, { onSuccess: done }), isSavingLevel: setLevel.isPending } : undefined}
        />
      )}
      {canViewMemberDetails && (
        <button type="button" onClick={() => openPanel(partnerUserId, 'adminMember')} className={`${secondaryButton} mb-[16px] w-full`}>
<<<<<<< Updated upstream
          পার্টনারের সব তথ্য দেখুন
=======
          See all the partner&apos;s details
>>>>>>> Stashed changes
        </button>
      )}
    </SidePanelShell>
  );
}
