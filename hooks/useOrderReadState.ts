'use client';

import { useQuery } from '@tanstack/react-query';
import { ChatReadPerson, chatService } from '@/services/chat.service';

/*
 * Who is in an order's chat and how far each of them has read it (owner, 2026-12-10). One light read for the whole
 * tab, kept fresh while the chat is open, so every message of mine can show who has seen it without a request of
 * its own. The backend decides who this viewer may see.
 */
export function useOrderReadState(orderId: string | null | undefined, isEnabled = true) {
  const { data = [] } = useQuery<ChatReadPerson[]>({
    queryKey: ['order-read-state', orderId],
    queryFn: () => chatService.getOrderReadState(orderId!),
    enabled: Boolean(orderId) && isEnabled,
    refetchInterval: 10000,
    staleTime: 5000,
  });
  return data;
}

/** The people who had read the chat past this message, and those who had not. */
export function splitBySeen(people: ChatReadPerson[], messageAt: string, senderId: string) {
  const at = new Date(messageAt).getTime();
  const others = people.filter((person) => person.userId !== senderId);
  const seen = others.filter((person) => person.lastReadAt !== null && new Date(person.lastReadAt).getTime() >= at);
  const notSeen = others.filter((person) => !(person.lastReadAt !== null && new Date(person.lastReadAt).getTime() >= at));
  return { seen, notSeen };
}
