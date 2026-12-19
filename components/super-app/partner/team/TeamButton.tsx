'use client';
import { PhoneCopyButton } from '@/components/ui/CopyButton';
import { useT } from '@/lib/i18n';

import { useState } from 'react';
import { HugeiconsIcon } from '@hugeicons/react';
import { railIconClass } from '../../RailIconButton';
import { Add01Icon, UserGroupIcon } from '@hugeicons/core-free-icons';
import { SidePanelShell } from '@/components/modals/SidePanelShell';
import { usePartnerTeam, useRemoveTeamSpecialist } from '@/hooks/usePartnerTeam';
import { SupportAvatar } from '../../support/SupportAvatar';
import { AddSpecialistForm } from './AddSpecialistForm';

/*
 * The team icon in the partner's profile header. Opens "My team": every specialist working under this
 * partner, how many jobs each has running, a form to add a new one, and "Remove" to take one out (owner,
 * 2026-12-09; refused while they have a job running).
 */
export function TeamButton({ userId, variant }: { userId: string; /** rail: the left bar on wide screens; header: the profile header on phones, where the rail is hidden. */ variant: 'rail' | 'header' }) {
  const t = useT();
  const [isOpen, setIsOpen] = useState(false);
  const [isAdding, setIsAdding] = useState(false);
  const { data: team = [], isLoading, isError } = usePartnerTeam(userId);
  const remove = useRemoveTeamSpecialist(userId);
  const askRemove = (specialistId: string, name: string) => {
    if (window.confirm(`${t('Remove')} ${name} ${t('from your team? If they have running jobs, give those to someone else or finish them first.')}`)) remove.mutate(specialistId);
  };

  const close = () => {
    setIsOpen(false);
    setIsAdding(false);
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        title={t('My team')}
        aria-label={t('My team')}
        className={
          variant === 'rail'
            ? railIconClass(isOpen)
            : 'relative flex size-[40px] shrink-0 cursor-pointer items-center justify-center rounded-full text-ink hover:bg-surface md:hidden'
        }
      >
        <HugeiconsIcon icon={UserGroupIcon} size={22} strokeWidth={variant === 'rail' && isOpen ? 2 : 1.7} />

      </button>

      {isOpen && (
        <SidePanelShell title={t('My team')} onClose={close}>
          <div className="pb-[24px]">
            {isAdding ? (
              <AddSpecialistForm userId={userId} onDone={() => setIsAdding(false)} onCancel={() => setIsAdding(false)} />
            ) : (
              <button
                type="button"
                onClick={() => setIsAdding(true)}
                className="flex w-full cursor-pointer items-center gap-[12px] rounded-[12px] border border-dashed border-primary p-[10px] text-left hover:bg-secondary"
              >
                <span className="flex size-[40px] items-center justify-center rounded-full bg-secondary text-primary">
                  <HugeiconsIcon icon={Add01Icon} size={20} />
                </span>
                <span className="text-[14px] font-semibold text-primary">{t('Add worker')}</span>
              </button>
            )}

            <p className="mb-[8px] mt-[20px] text-[13px] font-semibold uppercase tracking-[0.4px] text-muted">
              {t('Specialists')} ({team.length})
            </p>
            {isLoading && <p className="text-[14px] font-medium text-muted">{t('Loading your team...')}</p>}
            {isError && <p className="text-[14px] font-medium text-[#d64545]">{t('The team could not be loaded.')}</p>}
            {!isLoading && !isError && team.length === 0 && (
              <p className="rounded-[12px] bg-surface p-[14px] text-[13px] font-medium text-muted">{t('No specialist yet. Add one with “Add worker” above.')}</p>
            )}

            <ul className="flex flex-col gap-[8px]">
              {team.map((specialist) => {
                const name = specialist.name || (specialist.username ? `@${specialist.username}` : t('Unnamed'));
                return (
                  <li key={specialist.id} className="flex items-center gap-[12px] rounded-[12px] border border-line p-[10px]">
                    <SupportAvatar name={name} photo={specialist.profilePhoto} sizeClass="size-[40px]" />
                    <span className="flex min-w-0 flex-1 flex-col">
                      <span className="truncate text-[14px] font-semibold text-ink">{name}</span>
                      <span className="flex items-center gap-[2px] text-[12px] font-medium text-muted"><span className="truncate">{specialist.mobileNumber}</span><PhoneCopyButton number={specialist.mobileNumber} size={12} /></span>
                    </span>
                    <span className="flex shrink-0 flex-col items-end gap-[4px]">
                      <span className={`text-[12px] font-semibold ${specialist.isActive ? 'text-ink' : 'text-[#d64545]'}`}>
                        {specialist.isActive ? `${specialist.activeJobs} ${t('active job(s)')}` : t('Blocked')}
                      </span>
                      <button
                        type="button"
                        disabled={remove.isPending || specialist.activeJobs > 0}
                        onClick={() => askRemove(specialist.id, name)}
                        title={specialist.activeJobs > 0 ? t('They can be removed once the running jobs are finished') : t('Remove from the team')}
                        className="cursor-pointer text-[12px] font-semibold text-[#d64545] hover:underline disabled:cursor-not-allowed disabled:text-faint disabled:no-underline"
                      >
                        {t('Remove')}
                      </button>
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>
        </SidePanelShell>
      )}
    </>
  );
}
