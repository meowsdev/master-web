'use client';

import type { Order } from '@/types/order.types';
import type { Message } from '@/types/chat.types';
import type { ChatReadPerson } from '@/services/chat.service';
import { MessageBubble } from './MessageBubble';

/** What useOrderChat hands back about the messages that were unread when this chat opened. */
export interface UnreadMarker {
  ids: Set<string>;
  firstId?: string | null;
  count: number;
}

/*
 * One chat message on an order's timeline: whose it is, whether it was unread when the chat opened, the
 * sender's photo taken from the order's people, and who has read it. The client's, the partner's and the
 * staff's view of an order each wrote this same call; a message looks the same to all of them.
 */
export function OrderMessageEntry({
  message,
  order,
  userId,
  unread,
  readState,
}: {
  message: Message;
  order: Order;
  userId: string;
  unread: UnreadMarker;
  readState?: ChatReadPerson[];
}) {
  return (
    <MessageBubble
      message={message}
      isMine={message.senderId === userId}
      unread={{ isUnread: unread.ids.has(message.id), firstOfCount: message.id === unread.firstId ? unread.count : undefined }}
      senderPhoto={order.people?.find((person) => person.userId === message.senderId)?.photoUrl ?? null}
      readState={readState}
    />
  );
}
