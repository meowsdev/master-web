'use client';

import { useQuery } from '@tanstack/react-query';
import type { TimedCard } from '@/hooks/useOrderCardTimes';
import { ordersService } from '@/services/orders.service';
import { OrderStatusLogEntry, OrderStatusRequestEntry } from '@/types/order.types';
import { ORDER_STATUS_BOX_LABEL } from './OrderStatusBox';
import { paidText } from './CloseQuestions';

const ROLE_LABEL: Record<string, string> = {
  ADMIN: 'Admin',
  MANAGER: 'Manager',
  COUNSELOR: 'Counselor',
  PARTNER: 'Partner',
  SPECIALIST: 'Specialist',
};

/**
 * The bubble's title and text. A status move reads "In progress → Cancelled", a hold "Hold" / "Resume". A row where
<<<<<<< Updated upstream
 * neither changed (the partner's "পৌঁছেছেন, কাজ শুরু", an admin's "পার্টনার বদল: …") carries its own words in the
 * reason: its first line is the title, the rest the text (it used to say "পার্টনার বদল" for every such row, even an
=======
 * neither changed (the partner's "They have arrived, work started", an admin's "Partner change: …") carries its own words in the
 * reason: its first line is the title, the rest the text (it used to say "Partner change" for every such row, even an
>>>>>>> Stashed changes
 * arrival; owner, 2026-12-08).
 */
function titleAndText(entry: OrderStatusLogEntry): { title: string; text: string } {
  const paid = paidText(entry.clientPaid, entry.clientPaidAmount);
  const withPaid = (text: string) => [text, paid].filter(Boolean).join('\n');
  if (entry.fromStatus === entry.toStatus && entry.wasOnHold !== entry.isOnHold) return { title: entry.isOnHold ? 'Hold' : 'Resume', text: withPaid(entry.reason) };
  if (entry.fromStatus === entry.toStatus) {
    const [first, ...rest] = entry.reason.split('\n');
    return { title: first, text: withPaid(rest.join('\n')) };
  }
  const from = entry.wasOnHold ? 'Hold' : ORDER_STATUS_BOX_LABEL[entry.fromStatus].text;
  return { title: `${from} → ${ORDER_STATUS_BOX_LABEL[entry.toStatus].text}`, text: withPaid(entry.reason) };
}

const who = (name: string | null, role: string) =>
  `${name || ROLE_LABEL[role] || 'Staff'}${ROLE_LABEL[role] && name ? ` (${ROLE_LABEL[role]})` : ''}`;

const when = (iso: string) => new Date(iso).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });

interface Bubble {
  /** Who made the change, shown on top when it is not the viewer. */
  by: string;
  isMine: boolean;
  title: string;
  text: string;
  /** e.g. "Khaled Hasan (Admin) approved it". */
  note?: string;
  at: string;
  isRejected?: boolean;
}

/*
 * The order's status history in every role's order chat (owner, 2026-12-08): each change is its own small bubble at
 * the moment it happened, among the messages, like a sent message. The one who made it sees it on their side (right);
 * everyone else sees it on the left with that person's name. Never stretched across the chat. With showRequests
 * (partner, specialist and staff, never the client) the requests an admin turned down show too, from that admin.
 */
export function useStatusHistoryItems(orderId: string, showRequests = false): TimedCard[] {
  const { data: entries = [] } = useQuery({
    queryKey: ['order-status-log', orderId],
    queryFn: () => ordersService.getStatusLog(orderId),
    refetchInterval: 15_000,
  });
  const { data: requests = [] } = useQuery<OrderStatusRequestEntry[]>({
    queryKey: ['order-status-requests', orderId],
    queryFn: () => ordersService.getStatusRequests(orderId),
    enabled: showRequests,
    refetchInterval: 15_000,
  });

  const bubbles: Array<Bubble & { key: string }> = [
    ...entries.map((entry) => ({
      key: `status-${entry.id}`,
      by: who(entry.changedByName, entry.changedByRole),
      isMine: entry.isMine === true,
      ...titleAndText(entry),
      note: entry.approvedByName ? (entry.approvedByName.startsWith('Auto') ? entry.approvedByName : `${entry.approvedByName} (Admin) approved it`) : undefined,
      at: entry.createdAt,
    })),
    ...(showRequests ? requests : [])
      .filter((request) => request.state === 'REJECTED')
      .map((request) => ({
        key: `status-request-${request.id}`,
        by: `${request.decidedByName || 'Admin'} (Admin)`,
        isMine: request.isDecidedByMe === true,
        title: `${request.toStatus === 'COMPLETED' ? 'Work Complete' : request.onHold ? 'Hold' : 'Cancel'} request rejected`,
        text: `Request: ${request.reason}\nAdmin: ${request.decisionNote ?? ''}`,
        note: `${who(request.requestedByName, request.requestedByRole)} asked for it`,
        at: request.decidedAt ?? request.createdAt,
        isRejected: true,
      })),
  ];

  return bubbles.map(({ key, ...bubble }) => ({ key, at: new Date(bubble.at).getTime(), node: <StatusHistoryBubble {...bubble} /> }));
}

function StatusHistoryBubble({ by, isMine, title, text, note, at, isRejected }: Bubble) {
  return (
    // As wide as its words (up to 75%), on the side of the one who made the change, like MessageBubble.
    <div
      className={`w-fit max-w-[75%] shrink-0 rounded-[12px] border-l-[3px] px-[12px] py-[8px] text-ink ${isMine ? 'ml-auto bg-secondary' : 'bg-white'} ${isRejected ? 'border-[#d64545]' : isMine ? 'border-primary' : 'border-secondary'}`}
    >
      {!isMine && <p className="mb-[2px] text-[12px] font-semibold text-muted">{by}</p>}
      <p className="text-[11px] font-medium text-muted">Status update</p>
      <p className="text-[14px] font-semibold">{title}</p>
      {text && <p className="mt-[2px] whitespace-pre-line break-words text-[13px] font-medium">{text}</p>}
      {note && <p className="mt-[2px] text-[12px] font-medium text-muted">{note}</p>}
      <time className="mt-[2px] block text-right text-[11px] font-medium text-muted">{when(at)}</time>
    </div>
  );
}
