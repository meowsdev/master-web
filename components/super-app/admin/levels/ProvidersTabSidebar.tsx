'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useStaffPermissions } from '@/hooks/useStaffPermissions';
import { providerKycService } from '@/services/provider-kyc.service';
import type { User } from '@/types/auth.types';
import { ChipRow } from '../../ChipRow';
import { SupportDirectorySidebar } from '../../support/SupportDirectorySidebar';
import { bnNumber } from '../../provider/earnings/earnings-format';
import { LevelsSidebar } from './LevelsSidebar';

type ProvidersView = 'chat' | 'pending' | 'levels';

/*
 * The providers tab of the staff rail, three views of the same people:
 * - "চ্যাট": talk to every provider (and applicants), as before.
 * - "অপেক্ষমান": who applied to be a provider and waits for an admin; approve from here.
 * - "লেভেল": approved providers only, their level, the level targets, who gets orders first, the provider terms.
 * A view the staff member may not use is left out; with only "চ্যাট" left, the plain list shows with no switch.
 */
export function ProvidersTabSidebar({ user, onOpened, onOpenAuth }: { user: User; onOpened: () => void; onOpenAuth: () => void }) {
  const { canViewLevels, canViewKyc } = useStaffPermissions();
  const [view, setView] = useState<ProvidersView>('chat');
  // Same query as the rail's badge, so both show one number.
  const { data: requestCount = 0 } = useQuery({
    queryKey: ['kyc-request-count', user.id],
    queryFn: providerKycService.countRequests,
    enabled: canViewKyc,
    refetchInterval: 30000,
  });

  const views: Array<{ id: ProvidersView; label: string }> = [
    { id: 'chat', label: 'চ্যাট' },
    ...(canViewKyc ? [{ id: 'pending' as const, label: requestCount > 0 ? `অপেক্ষমান (${bnNumber(requestCount)})` : 'অপেক্ষমান' }] : []),
    ...(canViewLevels ? [{ id: 'levels' as const, label: 'লেভেল' }] : []),
  ];
  const current = views.some((item) => item.id === view) ? view : 'chat';

  if (views.length === 1) {
    return <SupportDirectorySidebar user={user} role="PROVIDER" onMemberOpened={onOpened} onOpenAuth={onOpenAuth} />;
  }

  const switcher = <ChipRow label="প্রোভাইডার" chips={views} activeId={current} onSelect={setView} rowClassName="pt-[12px] pb-[2px]" />;

  if (current === 'levels') return <LevelsSidebar user={user} onOpened={onOpened} onOpenAuth={onOpenAuth} topSlot={switcher} />;
  return (
    <SupportDirectorySidebar
      key={current}
      user={user}
      role="PROVIDER"
      onMemberOpened={onOpened}
      onOpenAuth={onOpenAuth}
      topSlot={switcher}
      requestsOnly={current === 'pending'}
    />
  );
}
