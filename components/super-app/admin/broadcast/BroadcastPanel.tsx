'use client';

import { useState } from 'react';
import { SidePanelShell } from '@/components/modals/SidePanelShell';
import { BroadcastAudienceRole, BroadcastChannel } from '@/services/broadcast.service';
import { UnderlineTabs } from '../../UnderlineTabs';
import { BroadcastComposer } from './BroadcastComposer';
import { BroadcastHistory } from './BroadcastHistory';
import { CHANNELS } from './broadcast-options';
import { useT } from '@/lib/i18n';

/*
 * Admin: one message (an offer or a notice) to many people. One row of tabs says what is being sent, the header's
 * own link swaps between writing a new one and what went out before, and the composer below walks the three steps.
 */
export function BroadcastPanel({ adminId, initialRole, onClose }: { adminId: string; initialRole: BroadcastAudienceRole; onClose: () => void }) {
  const t = useT();
  const [channel, setChannel] = useState<BroadcastChannel>('NOTIFICATION');
  const [isHistory, setIsHistory] = useState(false);
  return (
    <SidePanelShell
      title={t('Send to everyone')}
      onClose={onClose}
      headerAction={
        <button type="button" onClick={() => setIsHistory((value) => !value)} className="h-[32px] cursor-pointer rounded-[8px] px-[10px] text-[13px] font-semibold text-primary hover:bg-surface">
          {isHistory ? t('Write a new one') : t('Sent before')}
        </button>
      }
    >
      {/* Which of the two: the bell, or the Support chat. */}
      <UnderlineTabs tabs={CHANNELS} activeId={channel} onSelect={setChannel} label={t('Channel')} />
      <div className="pt-[18px]">
        {isHistory ? (
          <BroadcastHistory adminId={adminId} channel={channel} />
        ) : (
          <BroadcastComposer key={channel} adminId={adminId} channel={channel} initialRole={initialRole} onSent={() => setIsHistory(true)} />
        )}
      </div>
    </SidePanelShell>
  );
}
