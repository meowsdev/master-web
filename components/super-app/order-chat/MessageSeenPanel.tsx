'use client';

import { SidePanelShell } from '@/components/modals/SidePanelShell';
import { splitBySeen, useOrderReadState } from '@/hooks/useOrderReadState';
import { ChatReadPerson } from '@/services/chat.service';
import { useMessageSeenStore } from '@/store/useMessageSeenStore';
import { useOrderPanelStore } from '@/store/useOrderPanelStore';
import { SupportAvatar } from '../support/SupportAvatar';

const ROLE_LABEL: Record<ChatReadPerson['role'], string> = {
<<<<<<< Updated upstream
  CLIENT: 'ক্লায়েন্ট',
  PARTNER: 'পার্টনার',
  SPECIALIST: 'স্পেশালিস্ট',
  COUNSELOR: 'কাউন্সেলর',
  ADMIN: 'অফিস',
=======
  CLIENT: 'Client',
  PARTNER: 'Partner',
  SPECIALIST: 'Specialist',
  COUNSELOR: 'Counselor',
  ADMIN: 'Office',
>>>>>>> Stashed changes
};

const seenAt = (iso: string) =>
  new Date(iso).toLocaleString('en-GB', { timeZone: 'Asia/Dhaka', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', hour12: true });

function PersonRow({ person, at }: { person: ChatReadPerson; at?: string | null }) {
  const openPanel = useOrderPanelStore((state) => state.open);
  return (
    <button
      type="button"
      onClick={() => openPanel(person.userId, 'userProfile')}
      className="flex w-full cursor-pointer items-center gap-[10px] rounded-[10px] px-[8px] py-[8px] text-left hover:bg-surface"
    >
      <SupportAvatar name={person.name ?? ''} photo={person.photoUrl} sizeClass="size-[36px] text-[14px]!" />
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="truncate text-[14px] font-semibold text-ink">{person.name ?? ROLE_LABEL[person.role]}</span>
        <span className="truncate text-[12px] font-medium text-muted">
          {ROLE_LABEL[person.role]}
          {at ? ` · ${seenAt(at)}` : ''}
        </span>
      </span>
    </button>
  );
}

/*
 * "Who has seen it": the full list for one of my messages (owner, 2026-12-10), as WhatsApp's message info does —
 * those who have read past it, with when they last read the chat, and those who have not. Only the people this
 * viewer may see are in it (the backend decides, the same rule as the chat header's avatar row).
 */
export function MessageSeenPanel({ onClose }: { onClose: () => void }) {
  const target = useMessageSeenStore((state) => state.target);
  const people = useOrderReadState(target?.orderId, Boolean(target));
  if (!target) return null;
  const { seen, notSeen } = splitBySeen(people, target.messageAt, target.senderId);

  return (
    <SidePanelShell title="Who has seen it" onClose={onClose}>
      <div className="flex flex-col gap-[18px] pb-[24px]">
        {/* Whose message this is: the office opens this on anyone's message, so it has to say. */}
        <p className="px-[8px] text-[12px] font-medium text-muted">
          Sent by: <span className="font-semibold text-ink">{target.senderName ?? 'this person'}</span>
        </p>

        <section>
          <p className="mb-[4px] px-[8px] text-[13px] font-semibold text-ink">Seen ({seen.length})</p>
          {seen.length === 0 ? (
            <p className="px-[8px] text-[13px] font-medium text-muted">Nobody has seen it yet.</p>
          ) : (
            seen.map((person) => <PersonRow key={person.userId} person={person} at={person.lastReadAt} />)
          )}
        </section>

        <section>
          <p className="mb-[4px] px-[8px] text-[13px] font-semibold text-ink">Not seen ({notSeen.length})</p>
          {notSeen.length === 0 ? (
            <p className="px-[8px] text-[13px] font-medium text-muted">Everyone has seen it.</p>
          ) : (
            notSeen.map((person) => <PersonRow key={person.userId} person={person} />)
          )}
        </section>
      </div>
    </SidePanelShell>
  );
}
