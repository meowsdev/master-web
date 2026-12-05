'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { chatService } from '@/services/chat.service';
import { Order } from '@/types/order.types';
import { MessageType } from '@/types/chat.types';
import { RecordedVoice } from './useVoiceRecorder';
import { voiceFileUrl } from '@/lib/voice-message';

const apiErrorMessage = (error: unknown, fallback: string) => {
  const message = (error as { response?: { data?: { message?: string | string[] } } })?.response?.data?.message;
  return Array.isArray(message) ? message[0] : message || fallback;
};

/**
 * The messages of one order's tab, and sending into it, for either side of the chat.
 * The customer opens (or creates) their per-service conversation; the provider opens the same one
 * through their order, and the backend lets them in only for orders they handle (so does a technician put on
 * the order). An admin opens the
 * existing one for any order.
 * Messages carry the order id, so they never mix with General Chat. Keys carry the user id (rule 7).
 */
export function useOrderChat(order: Order, userId: string, viewer: 'CUSTOMER' | 'PROVIDER' | 'TECHNICIAN' | 'ADMIN') {
  const queryClient = useQueryClient();
  const [draft, setDraft] = useState('');
  const serviceId = order.service?.id ?? order.serviceId;

  const { data: conversation } = useQuery({
    // The customer's chat is found by the order's service, so the key is that service (always on the order). Keyed
    // by `order.service?.categoryId` it was `undefined` whenever an order came without its service, and then every
    // such order reused the first one's chat: a custom or quotation order (hidden custom service) got another main
    // service's chat and its messages were refused ("Order not found in this conversation").
    queryKey: ['order-conversation', userId, viewer === 'CUSTOMER' ? `service:${serviceId}` : order.id],
    queryFn: () => (viewer === 'CUSTOMER' ? chatService.getOrCreateConversation({ serviceId }) : chatService.getOrderConversation(order.id)),
    staleTime: Infinity,
    // Staff open an existing chat only; an order nobody has accepted yet has none (404). Ask again quietly
    // every 10 s instead of retrying the error, so the chat appears once the provider takes the order.
    retry: false,
    refetchInterval: (query) => (query.state.data ? false : 10000),
  });

  const messagesKey = ['order-chat-messages', userId, order.id];
  const { data: messages = [] } = useQuery({
    queryKey: messagesKey,
    queryFn: () => chatService.getMessages(conversation!.id, order.id),
    enabled: Boolean(conversation),
    refetchInterval: 4000,
  });

  const sendMessage = useMutation({
    mutationFn: (text: string) => chatService.sendMessage({ conversationId: conversation!.id, orderId: order.id, text }),
    onSuccess: () => {
      setDraft('');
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
    onSuccess: () => queryClient.invalidateQueries({ queryKey: messagesKey }),
    onError: (error) => toast.error(apiErrorMessage(error, 'ভয়েস মেসেজ পাঠানো যায়নি')),
  });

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
  };
}
