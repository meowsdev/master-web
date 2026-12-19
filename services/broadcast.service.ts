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

/**
 * What an SMS broadcast would cost and whether it may go out (POST /broadcasts/sms-plan). The server works these
 * out and enforces them again when the broadcast is created, so the popup and the send can never disagree.
 */
export interface BroadcastSmsPlan {
  /** Numbers that would really get it, after bad numbers and the test-number list are taken out. */
  recipients: number;
  invalidNumbers: number;
  notInTestList: number;
  /** Parts one copy costs: 1 for short English, 3 for the same length in Bangla. */
  segmentsPerMessage: number;
  isUnicode: boolean;
  totalSms: number;
  costPerSms: number;
  totalCost: number;
  /** The gateway balance in taka; null when it could not be read. */
  balance: number | null;
  balanceAccount: string | null;
  balanceError: string | null;
  balanceCheckedAt: string;
  affordableSms: number;
  affordableMessages: number;
  balanceAfter: number | null;
  minBalance: number;
  /** Empty when it may go out; each line is shown as it is. */
  blockers: string[];
  canSend: boolean;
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
  /** SENT, PARTIAL, FAILED, LOW_BALANCE, NONE; NO_GATEWAY on rows from before the gateway was wired in. */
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
  /** What the SMS half costs and whether it may go out. `sms` is null when this send has no SMS half. */
  smsPlan: async (body: BroadcastAudience & { channel: BroadcastChannel; message: string; viaApp: boolean; viaSms: boolean }) =>
    (await apiClient.post<{ recipients: number; sms: BroadcastSmsPlan | null }>('/broadcasts/sms-plan', body)).data,
  create: async (body: BroadcastAudience & { channel: BroadcastChannel; title?: string; message: string; viaApp: boolean; viaSms: boolean; smsConfirmed?: boolean; scheduledAt?: string }) => (await apiClient.post<Broadcast>('/broadcasts', body)).data,
  cancel: async (id: string) => (await apiClient.post<Broadcast>(`/broadcasts/${id}/cancel`)).data,
};
