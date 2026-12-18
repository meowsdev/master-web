'use client';

import { Fragment, type ReactNode } from 'react';
import type { Message } from '@/types/chat.types';
import { ChatHistoryScroll } from './ChatHistoryScroll';

export interface TimelineItem {
  key: string;
  node: ReactNode;
}

/*
 * The scrolling body of an order's chat: the cards and messages of one order, oldest first, with the older
 * history loaded as the reader scrolls up. The client's, the partner's and the staff's view of an order each
 * wrote this same block; they differ in what goes on the timeline, never in how it scrolls.
 *
 * `lastIsMine` tells ChatHistoryScroll whether the newest thing is this person's own message, which is what
 * decides between jumping to the bottom and leaving the reader where they are.
 */
export function OrderChatTimeline({
  items,
  messages,
  userId,
  older,
}: {
  items: TimelineItem[];
  messages: Message[];
  userId: string;
  older: { hasMore: boolean; isLoading: boolean; load: () => void };
}) {
  const lastKey = items.at(-1)?.key;
  const lastMessage = messages.at(-1);

  return (
    <ChatHistoryScroll
      className="flex min-h-0 flex-1 flex-col gap-[12px] overflow-y-auto bg-surface p-[16px]"
      firstKey={items[0]?.key}
      lastKey={lastKey}
      lastIsMine={Boolean(lastMessage && lastKey === `message-${lastMessage.id}` && lastMessage.senderId === userId)}
      hasOlder={older.hasMore}
      isLoadingOlder={older.isLoading}
      onLoadOlder={older.load}
    >
      {items.map((item) => (
        <Fragment key={item.key}>{item.node}</Fragment>
      ))}
    </ChatHistoryScroll>
  );
}
