'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { chatService } from '@/services/chat.service';
import { Order } from '@/types/order.types';
import { Message, MessageType } from '@/types/chat.types';
import { RecordedVoice } from './useVoiceRecorder';
import { voiceFileUrl } from '@/lib/voice-message';
import { compressImage } from '@/lib/image-compress';
import { useOpenChatStore } from '@/store/useOpenChatStore';
import { useReadOrderNotifications } from './useNotifications';
import { useOrderActivityStore } from '@/store/useOrderActivityStore';
import { chatUnreadKey, useChatUnread } from './useChatUnread';

/** Messages per page: the newest this many open the chat; scrolling up loads this many older at a time. */
export const CHAT_PAGE_SIZE = 15;
const NO_MESSAGES: Message[] = [];

const apiErrorMessage = (error: unknown, fallback: string) => {
  const message = (error as { response?: { data?: { message?: string | string[] } } })?.response?.data?.message;
  return Array.isArray(message) ? message[0] : message || fallback;
};

/**
 * The messages of one order's tab, and sending into it, for either side of the chat.
 * The client opens (or creates) their per-service conversation; the partner opens the same one
 * through their order, and the backend lets them in only for orders they handle (so does a specialist put on
 * the order). An admin opens the
 * existing one for any order.
 * Messages carry the order id, so they never mix with General Chat. Keys carry the user id (rule 7).
 */
export function useOrderChat(order: Order, userId: string, viewer: 'CLIENT' | 'PARTNER' | 'SPECIALIST' | 'ADMIN') {
  const queryClient = useQueryClient();
  const [draft, setDraft] = useState('');
  const serviceId = order.service?.id ?? order.serviceId;

  const { data: conversation } = useQuery({
    // The client's chat is found by the order's service, so the key is that service (always on the order). Keyed
    // by `order.service?.categoryId` it was `undefined` whenever an order came without its service, and then every
    // such order reused the first one's chat: a custom or quotation order (hidden custom service) got another main
    // service's chat and its messages were refused ("Order not found in this conversation").
    queryKey: ['order-conversation', userId, viewer === 'CLIENT' ? `service:${serviceId}` : order.id],
    queryFn: () => (viewer === 'CLIENT' ? chatService.getOrCreateConversation({ serviceId }) : chatService.getOrderConversation(order.id)),
    staleTime: Infinity,
    // Staff open an existing chat only; an order nobody has accepted yet has none (404). Ask again quietly
    // every 10 s instead of retrying the error, so the chat appears once the partner takes the order.
    retry: false,
    refetchInterval: (query) => (query.state.data ? false : 10000),
  });

  // 'paged': the pages never share a cache entry with the older one-list shape. Refreshes elsewhere (calls, alerts)
  // name the key without it and still match, as React Query matches the start of a key.
  const messagesKey = ['order-chat-messages', userId, order.id, 'paged'];
  // Pages, newest first (the server answers newest first): each next page is older than the last one's oldest. A poll
  // refreshes the pages already loaded, each from the fresh one before it, so nothing is skipped.
  const messagesQuery = useInfiniteQuery({
    queryKey: messagesKey,
    queryFn: ({ pageParam }) => chatService.getMessages(conversation!.id, order.id, { limit: CHAT_PAGE_SIZE, before: pageParam }),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (page) => (page.length < CHAT_PAGE_SIZE ? undefined : page[page.length - 1]?.id),
    enabled: Boolean(conversation),
    refetchInterval: 4000,
  });
  const pages = messagesQuery.data?.pages;
  // Oldest first, as the timeline reads them.
  const messages = useMemo(() => (pages ? pages.flat().reverse() : NO_MESSAGES), [pages]);
  const { hasNextPage, isFetchingNextPage, fetchNextPage } = messagesQuery;

  const sendMessage = useMutation({
    mutationFn: (text: string) => chatService.sendMessage({ conversationId: conversation!.id, orderId: order.id, text }),
    onSuccess: () => {
      setDraft('');
      useOrderActivityStore.getState().bump(order.id);
      queryClient.invalidateQueries({ queryKey: messagesKey });
    },
    onError: (error) => toast.error(apiErrorMessage(error, 'Message could not be sent')),
  });

  // A voice message: upload the recording, then send its path as an AUDIO message.
  const sendVoice = useMutation({
    mutationFn: async (voice: RecordedVoice) => {
      const path = await chatService.uploadVoiceMessage(voice.audio, voice.extension);
      return chatService.sendMessage({ conversationId: conversation!.id, orderId: order.id, type: MessageType.AUDIO, fileUrl: voiceFileUrl(path, voice.seconds) });
    },
    onSuccess: () => {
      useOrderActivityStore.getState().bump(order.id);
      queryClient.invalidateQueries({ queryKey: messagesKey });
    },
    onError: (error) => toast.error(apiErrorMessage(error, 'The voice message could not be sent')),
  });

  // A photo: shrink it in the browser (about 200-400 KB), upload it, then send its path as an IMAGE message, with what
  // was typed as its caption.
  const sendImage = useMutation({
    mutationFn: async ({ file, caption }: { file: File; caption: string }) => {
      const image = await compressImage(file).catch(() => {
        throw new Error('The picture could not be opened. Use a JPG or PNG.');
      });
      const path = await chatService.uploadChatImage(image.blob, image.extension);
      return chatService.sendMessage({ conversationId: conversation!.id, orderId: order.id, type: MessageType.IMAGE, fileUrl: path, text: caption.trim() || undefined });
    },
    onSuccess: (_message, { caption }) => {
      if (caption.trim()) setDraft('');
      useOrderActivityStore.getState().bump(order.id);
      queryClient.invalidateQueries({ queryKey: messagesKey });
    },
    onError: (error) => toast.error(error instanceof Error && !('response' in error) ? error.message : apiErrorMessage(error, 'The picture could not be sent')),
  });

  const unread = useUnreadMarker(order.id, userId, conversation?.id, messages);

  const submit = () => {
    if (draft.trim() && conversation) sendMessage.mutate(draft.trim());
  };

  return {
    messages,
    draft,
    setDraft,
    submit,
    canSend: Boolean(draft.trim() && conversation) && !sendMessage.isPending,
    /** Left out until the chat exists, so the mic says "coming soon" rather than failing. */
    sendVoice: conversation ? (voice: RecordedVoice) => sendVoice.mutate(voice) : undefined,
    isSendingVoice: sendVoice.isPending,
    sendImage: conversation ? (file: File, caption: string) => sendImage.mutate({ file, caption }) : undefined,
    isSendingImage: sendImage.isPending,
    /** Older messages, loaded a page at a time when the reader scrolls up. */
    older: { hasMore: Boolean(hasNextPage), isLoading: isFetchingNextPage, load: () => void fetchNextPage() },
    /** The messages that were unread when this chat opened (highlighted until it closes), and the first of them. */
    unread,
  };
}

const isWatching = () => typeof document !== 'undefined' && document.visibilityState === 'visible' && document.hasFocus();

/*
 * Unread in an open chat, like WhatsApp: the messages from others that came after this person last read the tab are
 * remembered when it opens and stay highlighted, under an "N unread" line, while it is open. Meanwhile the tab is
 * marked read (for this person only) whenever it is on screen and something new came in; a message that arrives
 * while it is on screen is never highlighted. The tab in the background keeps new messages unread.
 */
function useUnreadMarker(orderId: string, userId: string, conversationId: string | undefined, messages: Message[]) {
  const queryClient = useQueryClient();
  const summary = useChatUnread();
  const readOrderNotifications = useReadOrderNotifications();
  // The highlighted batch: messages from others with from < time <= to. `to` stays open (Infinity) until the chat is
  // first seen on screen; then it freezes, so what arrives while watching is not highlighted.
  const [batch, setBatch] = useState<{ orderId: string; from: number; to: number } | null>(null);
  const markedUpTo = useRef<{ orderId: string; at: number }>({ orderId, at: 0 });
  const [isOnScreen, setIsOnScreen] = useState(isWatching);
  const wasAway = useRef(false);
  useEffect(() => {
    if (!isOnScreen) wasAway.current = true;
  }, [isOnScreen]);

  // This chat is the open one: a new message here does not ring (useChatNotifications).
  useEffect(() => {
    useOpenChatStore.getState().setOrderId(orderId);
    return () => {
      if (useOpenChatStore.getState().orderId === orderId) useOpenChatStore.getState().setOrderId(null);
    };
  }, [orderId]);

  // Opening the order itself reads what the bell said about it, so the same news is never unread twice.
  useEffect(() => {
    void readOrderNotifications(orderId);
  }, [orderId, readOrderNotifications]);

  useEffect(() => {
    const update = () => setIsOnScreen(isWatching());
    document.addEventListener('visibilitychange', update);
    window.addEventListener('focus', update);
    window.addEventListener('blur', update);
    return () => {
      document.removeEventListener('visibilitychange', update);
      window.removeEventListener('focus', update);
      window.removeEventListener('blur', update);
    };
  }, []);

  // Once, when the chat opens: where this person's unread starts (nothing unread: nothing to highlight). Set while
  // rendering, React's way to derive state from new data without an extra effect pass.
  if (summary.isLoaded && (!batch || batch.orderId !== orderId)) {
    const tab = summary.orders[orderId];
    const from = tab ? (tab.lastReadAt ? new Date(tab.lastReadAt).getTime() : 0) : Number.POSITIVE_INFINITY;
    setBatch({ orderId, from, to: Number.POSITIVE_INFINITY });
  }

  const newestFromOthers = useMemo(
    () => messages.reduce((latest, message) => (message.senderId !== userId ? Math.max(latest, new Date(message.createdAt).getTime()) : latest), 0),
    [messages, userId],
  );

  // On screen and something new from others: read, for this person.
  useEffect(() => {
    if (!conversationId || !isOnScreen || newestFromOthers === 0) return;
    if (!batch || batch.orderId !== orderId) return;
    const readUpTo = markedUpTo.current.orderId === orderId ? markedUpTo.current.at : 0;
    if (readUpTo >= newestFromOthers) return;
    // Back to the chat after new messages came while away: those become the highlighted batch, as in WhatsApp.
    if (wasAway.current && readUpTo > 0) setBatch({ orderId, from: readUpTo, to: newestFromOthers });
    else if (batch.to === Number.POSITIVE_INFINITY) setBatch({ ...batch, to: newestFromOthers });
    wasAway.current = false;
    markedUpTo.current = { orderId, at: newestFromOthers };
    void chatService
      .markTabRead(conversationId, orderId)
      .then(() => queryClient.invalidateQueries({ queryKey: chatUnreadKey(userId) }))
      .catch(() => {
        markedUpTo.current = { orderId, at: 0 };
      });
  }, [conversationId, isOnScreen, newestFromOthers, orderId, userId, queryClient, batch]);

  return useMemo(() => {
    const ids = new Set<string>();
    if (batch && batch.orderId === orderId) {
      for (const message of messages) {
        const at = new Date(message.createdAt).getTime();
        if (message.senderId !== userId && at > batch.from && at <= batch.to) ids.add(message.id);
      }
    }
    const firstId = messages.find((message) => ids.has(message.id))?.id ?? null;
    return { ids, firstId, count: ids.size };
  }, [batch, orderId, messages, userId]);
}
