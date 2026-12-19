import { apiClient } from '@/lib/axios';

export type BroadcastAudienceRole = 'CLIENT' | 'PARTNER' | 'SPECIALIST' | 'COUNSELOR' | 'STAFF' | 'ALL' | 'EVERYONE';
/** Where a broadcast lands: the person's Support chat, or their notification bell. */
export type BroadcastChannel = 'MESSAGE' | 'NOTIFICATION';
export type BroadcastVerification = 'ALL' | 'VERIFIED' | 'UNVERIFIED';
export type BroadcastPickMode = 'ALL' | 'TOP' | 'SELECTED';
/**
 * How reachable someone is right now (owner, 2026-12-19). ONLINE / OFFLINE is this minute's socket: would a
 * notification arrive now. LOGGED_IN / LOGGED_OUT is whether a session exists at all: logged out means SMS them.
 */
export type BroadcastPresence = 'ALL' | 'ONLINE' | 'OFFLINE' | 'LOGGED_IN' | 'LOGGED_OUT';

/** Who gets a broadcast. */
export interface BroadcastAudience {
  audienceRole: BroadcastAudienceRole;
  verification: BroadcastVerification;
  presence: BroadcastPresence;
  pickMode: BroadcastPickMode;
  topN?: number;
  includeIds?: string[];
  excludeIds?: string[];
}

export interface BroadcastPerson {
  id: string;
  name: string | null;
  role: string;
  mobileNumber: string;
  profilePhoto: string | null;
  isVerified: boolean;
  completedOrders: number;
}

export interface BroadcastPreview {
  count: number;
  byRole: { CLIENT: number; PARTNER: number; SPECIALIST: number };
  sample: BroadcastPerson[];
}

export interface Broadcast {
  id: string;
  channel: BroadcastChannel;
  /** NOTIFICATION only: its one-line title. */
  title: string | null;
  message: string;
  audienceRole: BroadcastAudienceRole;
  verification: BroadcastVerification;
  pickMode: BroadcastPickMode;
  topN: number | null;
  viaApp: boolean;
  viaSms: boolean;
  scheduledAt: string;
  status: 'SCHEDULED' | 'SENDING' | 'SENT' | 'CANCELLED' | 'FAILED';
  recipientCount: number;
  appSent: number;
  /** NO_GATEWAY: SMS was asked for, but no SMS gateway is set up yet. */
  smsStatus: string;
  error: string | null;
  sentAt: string | null;
  createdAt: string;
  createdBy?: { id: string; name: string | null };
}

/** Admin only: offers and notices to many clients, partners and specialists. */
export const broadcastService = {
  list: async () => (await apiClient.get<Broadcast[]>('/broadcasts')).data,
  candidates: async (role: BroadcastAudienceRole, verification: BroadcastVerification, presence: BroadcastPresence, search: string) =>
    (await apiClient.get<BroadcastPerson[]>('/broadcasts/candidates', { params: { role, verification, presence, search: search || undefined } })).data,
  preview: async (audience: BroadcastAudience) => (await apiClient.post<BroadcastPreview>('/broadcasts/preview', audience)).data,
  create: async (body: BroadcastAudience & { channel: BroadcastChannel; title?: string; message: string; viaApp: boolean; viaSms: boolean; scheduledAt?: string }) => (await apiClient.post<Broadcast>('/broadcasts', body)).data,
  cancel: async (id: string) => (await apiClient.post<Broadcast>(`/broadcasts/${id}/cancel`)).data,
};
