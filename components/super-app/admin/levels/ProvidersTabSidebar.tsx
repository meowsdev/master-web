'use client';

import { useState } from 'react';
import { useStaffPermissions } from '@/hooks/useStaffPermissions';
import type { User } from '@/types/auth.types';
import { ChipRow } from '../../ChipRow';
import { SupportDirectorySidebar } from '../../support/SupportDirectorySidebar';
import { LevelsSidebar } from './LevelsSidebar';

type ProvidersView = 'chat' | 'levels';

const VIEWS: ReadonlyArray<{ id: ProvidersView; label: string }> = [
  { id: 'chat', label: 'চ্যাট' },
  { id: 'levels', label: 'লেভেল' },
];

/*
 * The providers tab of the staff rail. Two views of the same people: "চ্যাট" (talk to them, verify them) and
 * "লেভেল" (their level, the level targets, who gets orders first, the provider terms). Staff who may not see
 * levels get the chat list alone, exactly as before.
 */
export function ProvidersTabSidebar({ user, onOpened, onOpenAuth }: { user: User; onOpened: () => void; onOpenAuth: () => void }) {
  const { canViewLevels } = useStaffPermissions();
  const [view, setView] = useState<ProvidersView>('chat');

  if (!canViewLevels) {
    return <SupportDirectorySidebar user={user} role="PROVIDER" onMemberOpened={onOpened} onOpenAuth={onOpenAuth} />;
  }

  const switcher = <ChipRow label="প্রোভাইডার" chips={VIEWS} activeId={view} onSelect={setView} rowClassName="pt-[12px] pb-[2px]" />;

  return view === 'levels' ? (
    <LevelsSidebar user={user} onOpened={onOpened} onOpenAuth={onOpenAuth} topSlot={switcher} />
  ) : (
    <SupportDirectorySidebar user={user} role="PROVIDER" onMemberOpened={onOpened} onOpenAuth={onOpenAuth} topSlot={switcher} />
  );
}
