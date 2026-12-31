import type { Message } from '@/types/chat.types';

/**
 * The Inbox: a client's own threads with partners, and who they could talk to.
 *
 * A thread is a `ChatSession` like any other — same messages, same socket, same calls — told apart by
 * `directPartnerId` holding the partner's user id. It never holds an order: an order is a tab inside the
 * client's chat for a main service, which is the `directPartnerId === ''` row and is not this.
 *
 * Who may do what (owner, 2026-12-31): only a **client** starts a thread, from the partner directory.
 * A **partner** gets a list and replies in it — no directory, no way to look for someone to message.
 * **Staff** read every thread and may answer in one too (owner, 2026-12-31; it was read-only until he
 * said so). Their message carries their name and role, so the office is never taken for the partner.
 */

/** `directPartnerId` on a session that is a service chat, not a direct thread. */
export const SERVICE_CHAT = '';

/** One row of `GET /chat/conversations?direct=true`. */
export interface InboxThread {
  id: string;
  updatedAt: string;
  /** The partner's user id. Never empty in a direct thread. */
  directPartnerId: string;
  /** **The viewer's own** unread, not the thread's. Opening a thread clears it for whoever opened it. */
  unreadCount: number;
  lastMessage: Pick<Message, 'id' | 'text' | 'type' | 'createdAt' | 'senderId'> | null;
  clientUser: InboxPerson | null;
  partnerUser: InboxPerson | null;
}

export interface InboxPerson {
  id: string;
  name: string | null;
  profilePhoto: string | null;
  /** Staff may see it. **Never show a client's number to a partner.** */
  mobileNumber?: string | null;
}

/**
 * Who the thread is with, which depends on who is looking: a client's threads are with partners, a
 * partner's with their clients. Staff are neither side, so they are shown the client and the partner
 * names both — `othersideOf` gives them the client, and the partner is read straight off the row.
 */
export function othersideOf(thread: InboxThread, viewerId: string | undefined) {
  const viewerIsClient = thread.clientUser?.id === viewerId;
  const other = viewerIsClient ? thread.partnerUser : thread.clientUser;
  return {
    id: other?.id ?? '',
    /*
     * An account with no name yet is called by what it is **in this thread** (owner, 2026-12-31): the client
     * who wrote to a partner reads "Client", not "Partner". The old fallback said "Partner" to both sides, so a
     * partner's own list named every nameless client after themselves.
     */
    name: other?.name?.trim() || (viewerIsClient ? 'Partner' : 'Client'),
    photoUrl: other?.profilePhoto ?? null,
  };
}

/** What the rail's badge shows: the viewer's own unread across their threads. */
export const totalUnread = (threads: InboxThread[]) =>
  threads.reduce((sum, thread) => sum + (thread.unreadCount || 0), 0);
