import { apiClient } from '@/lib/axios';
import type { InboxThread } from '@/types/inbox.types';
import { ChatSession, ChatUnread, Message, MessageType } from '@/types/chat.types';

export interface SendMessageDto {
  conversationId?: string;
  sessionId?: string;
  text?: string;
  fileUrl?: string;
  type?: MessageType;
  /** The order tab the message belongs to; omit for General Chat. */
  orderId?: string;
}

export interface CreateConversationDto {
  serviceId?: string;
  partnerId?: string;
  clientProfileId?: string;
}

export interface CustomOfferDto {
  conversationId: string;
  serviceId?: string;
  customPrice: number;
  description: string;
  duration?: string;
  expiresInHours?: number;
}

/** One person in an order's chat and how far they have read it (null: they have never opened the tab). */
export interface ChatReadPerson {
  userId: string;
  role: 'CLIENT' | 'PARTNER' | 'SPECIALIST' | 'COUNSELOR' | 'ADMIN';
  name: string | null;
  photoUrl: string | null;
  lastReadAt: string | null;
}

export const chatService = {
  /**
   * Who is in an order's chat and how far each has read it: the web works out from this who has seen a message.
   * The backend only lists the people this viewer may see, the same as the chat header's avatar row.
   */
  getOrderReadState: async (orderId: string) => {
    const response = await apiClient.get<{ sessionId: string | null; people: ChatReadPerson[] }>(`/chat/orders/${orderId}/read-state`);
    return response.data.people;
  },

  /** Partner / specialist: the client's conversation for one of their own orders. */
  getOrderConversation: async (orderId: string) => {
    const response = await apiClient.get<ChatSession>(`/chat/orders/${orderId}/conversation`);
    return response.data;
  },

  getOrCreateConversation: async (dto: CreateConversationDto) => {
    const payload: Record<string, unknown> = {};
    if (dto.serviceId?.trim()) payload.serviceId = dto.serviceId.trim();
    if (dto.partnerId?.trim()) payload.partnerId = dto.partnerId.trim();
    if (dto.clientProfileId?.trim()) payload.clientProfileId = dto.clientProfileId.trim();

    const response = await apiClient.post<ChatSession>(
      '/chat/conversations',
      payload
    );
    return response.data;
  },

  /**
   * Newest first. `orderId` omitted: General Chat plus every order tab; pass 'general' for General Chat only.
   * `page`: how many, and only those older than message `before` (scrolling up).
   */
  getMessages: async (conversationId: string, orderId?: string, page?: { limit: number; before?: string }) => {
    const response = await apiClient.get<Message[]>(
      `/chat/conversations/${conversationId}/messages`,
      { params: { ...(orderId ? { orderId } : {}), ...(page ? { limit: page.limit, ...(page.before ? { before: page.before } : {}) } : {}) } }
    );
    return response.data;
  },

  sendMessage: async (dto: SendMessageDto) => {
    const conversationId = dto.conversationId || dto.sessionId;
    const payload: Record<string, unknown> = {
      conversationId: conversationId!,
      type: dto.type || MessageType.TEXT,
    };
    if (dto.text?.trim()) {
      payload.text = dto.text.trim();
    }
    if (dto.fileUrl?.trim()) {
      payload.fileUrl = dto.fileUrl.trim();
    }
    if (dto.orderId) {
      payload.orderId = dto.orderId;
    }
    const response = await apiClient.post<Message>('/chat/messages', payload);
    return response.data;
  },

  /** The signed-in person's unread messages per order tab (their own read marks). */
  getUnread: async () => (await apiClient.get<ChatUnread>('/chat/unread')).data,

  /** The signed-in person has seen this order tab up to now. */
  markTabRead: async (conversationId: string, orderId: string) => {
    await apiClient.post(`/chat/conversations/${conversationId}/read-mark`, { orderId });
  },

  /** A recorded voice message: uploaded first, its path is then sent as an AUDIO message (lib/voice-message.ts). */
  uploadVoiceMessage: async (audio: Blob, extension: string) => {
    const form = new FormData();
    form.append('audio', audio, `voice${extension}`);
    const response = await apiClient.post<{ url: string }>('/uploads/voice-message', form, { headers: { 'Content-Type': 'multipart/form-data' } });
    return response.data.url;
  },

  /** A chat photo, already shrunk (lib/image-compress.ts): returns its path, to send as an IMAGE message. */
  uploadChatImage: async (image: Blob, extension: string) => {
    const form = new FormData();
    form.append('image', image, `photo${extension}`);
    const response = await apiClient.post<{ url: string }>('/uploads/chat-image', form, { headers: { 'Content-Type': 'multipart/form-data' } });
    return response.data.url;
  },

  sendCustomOffer: async (dto: CustomOfferDto) => {
    const offerPayload = JSON.stringify({
      type: 'OFFER',
      price: dto.customPrice,
      description: dto.description,
      duration: dto.duration || 'Standard Dispatch',
      expiresInHours: dto.expiresInHours || 24,
      createdAt: new Date().toISOString(),
      status: 'ACTIVE',
    });

    const response = await apiClient.post<Message>('/chat/messages', {
      conversationId: dto.conversationId,
      type: MessageType.OFFER,
      text: offerPayload,
    });
    return response.data;
  },

  getUserConversations: async (unreadOnly?: boolean) => {
    const response = await apiClient.get<ChatSession[]>('/chat/conversations', {
      params: unreadOnly ? { unreadOnly: 'true' } : undefined,
    });
    return response.data;
  },

  /**
   * The Inbox's own threads, one per partner. The same route as `getUserConversations`, which without
   * `direct` answers with the service chats every order is a tab inside — byte for byte what it always
   * answered, so no existing list here shifts under this.
   */
  getDirectThreads: async () => {
    const response = await apiClient.get<InboxThread[]>('/chat/conversations', {
      params: { direct: 'true' },
    });
    return response.data;
  },

  /**
   * The client's own thread with one partner, started from the Inbox (owner, 2026-12-31). Idempotent: the
   * same two people always land in the same thread. Only a client may call it — the backend answers a
   * partner or a staff member with 403, so hiding the directory in the UI is not the guard.
   *
   * `serviceId` only decides which service the thread is filed under; what is said in it is not limited
   * to that service. Left out, the backend files it under the partner's first skill.
   */
  openDirectThread: async (partnerId: string, serviceId?: string) => {
    const response = await apiClient.post<ChatSession>('/chat/direct', {
      partnerId,
      ...(serviceId ? { serviceId } : {}),
    });
    return response.data;
  },

  markConversationAsRead: async (conversationId: string) => {
    const response = await apiClient.patch<{ success: boolean; count: number; conversationId: string }>(
      `/chat/conversations/${conversationId}/read`
    );
    return response.data;
  },

  assignPartner: async (conversationId: string, partnerUserId: string) => {
    const response = await apiClient.post(
      `/chat/conversations/${conversationId}/assign-partner`,
      { userId: partnerUserId }
    );
    return response.data;
  },

  setCounselorStatus: async (isOnline: boolean) => {
    const response = await apiClient.patch('/chat/counselor/status', {
      isOnline,
    });
    return response.data;
  },
};

