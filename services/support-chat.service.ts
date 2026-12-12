import { apiClient } from '@/lib/axios';
import { MySupportThread, SendSupportMessageInput, SupportDirectoryEntry, SupportLock, SupportMemberRole, SupportMessage, SupportReadState, SupportUnread } from '@/types/support-chat.types';

/* Direct chat between platform staff and a provider/customer. The backend decides who may see which thread. */
export const supportChatService = {
  getDirectory: async (role: SupportMemberRole, search: string) => {
    const response = await apiClient.get<SupportDirectoryEntry[]>('/support-chat/directory', {
      params: { role, ...(search.trim() ? { search: search.trim() } : {}) },
    });
    return response.data;
  },

  openThreadForMember: async (memberId: string) => {
    const response = await apiClient.post<{ threadId: string }>('/support-chat/threads', { memberId });
    return response.data;
  },

  /** Staff: unread member messages per list, for the rail's counts. */
  getUnreadForStaff: async () => (await apiClient.get<SupportUnread>('/support-chat/unread')).data,

  getMine: async () => (await apiClient.get<MySupportThread>('/support-chat/me')).data,

  openOwnThread: async () => (await apiClient.post<{ threadId: string }>('/support-chat/me')).data,

  /** Oldest first. `page`: the newest `limit`, or those older than message `before` (scrolling up). */
  getMessages: async (threadId: string, page?: { limit: number; before?: string }) =>
    (await apiClient.get<SupportMessage[]>(`/support-chat/threads/${threadId}/messages`, {
      params: page ? { limit: page.limit, ...(page.before ? { before: page.before } : {}) } : undefined,
    })).data,

  /** A plain string is a text message; otherwise a file already uploaded (voice, photo, PDF). */
  sendMessage: async (threadId: string, input: string | SendSupportMessageInput) =>
    (await apiClient.post<SupportMessage>(`/support-chat/threads/${threadId}/messages`, typeof input === 'string' ? { text: input } : input)).data,

  /** A PDF for the Support chat (up to 10 MB): returns its path, to send as a FILE message. */
  uploadDocument: async (file: Blob, name: string) => {
    const form = new FormData();
    form.append('file', file, name);
    const response = await apiClient.post<{ url: string }>('/uploads/chat-document', form, { headers: { 'Content-Type': 'multipart/form-data' } });
    return response.data.url;
  },

  /** Support lock: who handles the thread now. */
  getLock: async (threadId: string) => (await apiClient.get<SupportLock>(`/support-chat/threads/${threadId}/lock`)).data,
  /** Take it (or keep it: open, typing); takeOver: admin / manager, from whoever has it. */
  claimLock: async (threadId: string, takeOver = false) => (await apiClient.post<SupportLock>(`/support-chat/threads/${threadId}/lock`, takeOver ? { takeOver } : {})).data,
  releaseLock: async (threadId: string) => {
    await apiClient.delete(`/support-chat/threads/${threadId}/lock`);
  },

  /** Chat ticks: how far the other side has read this thread. */
  getReadState: async (threadId: string) =>
    (await apiClient.get<SupportReadState>(`/support-chat/threads/${threadId}/read-state`)).data,

  markRead: async (threadId: string) => {
    await apiClient.post(`/support-chat/threads/${threadId}/read`);
  },
};
