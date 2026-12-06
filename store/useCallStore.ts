import { create } from 'zustand';
import type { CallParticipant, CallSummary } from '@/lib/call/call-types';

/**
 * idle: no call. outgoing: I started it, nobody answered yet. connecting: joining / media starting.
 * active: talking (someone else is in). reconnecting: my connection dropped, coming back into the same call.
 * ended: the short "call ended" moment before the screen closes.
 */
export type CallStatus = 'idle' | 'outgoing' | 'connecting' | 'active' | 'reconnecting' | 'ended';

/** The media link to one other person: connecting at first, reconnecting while it is being repaired. */
export type PeerLinkState = 'connecting' | 'connected' | 'reconnecting' | 'failed';

interface CallState {
  /** The call this tab is in (or calling out on). */
  call: CallSummary | null;
  status: CallStatus;
  /** Calls ringing for me right now (newest last). */
  incoming: CallSummary[];
  /** Other tabs in my call, by socket id. */
  peers: Record<string, CallParticipant>;
  /** The media link to each of them, by socket id. */
  peerStates: Record<string, PeerLinkState>;
  /** Their audio/video, by socket id. */
  remoteStreams: Record<string, MediaStream>;
  localStream: MediaStream | null;
  muted: boolean;
  cameraOff: boolean;
  /** A video call where my camera could not start: I am in it with audio only. */
  noCamera: boolean;
  /** The browser refused to play the others' sound until the person taps the page. */
  audioBlocked: boolean;
  /** The call card shrunk to a small bar (it stays on top either way). */
  minimized: boolean;
  /** Server clock minus this device's clock, in ms (from the last call payload). */
  clockSkew: number;
  /** GROUP calls running in each place (`scopeKey(scope, scopeId)`), for the chat's "Ongoing call · Join" bar. */
  scopeCalls: Record<string, CallSummary>;
  /** Why the last call ended, shown for a moment. */
  endedReason: string | null;
}

export const initialCallState: CallState = {
  call: null,
  status: 'idle',
  incoming: [],
  peers: {},
  peerStates: {},
  remoteStreams: {},
  localStream: null,
  muted: false,
  cameraOff: true,
  noCamera: false,
  audioBlocked: false,
  minimized: false,
  clockSkew: 0,
  scopeCalls: {},
  endedReason: null,
};

/** Written only by lib/call/call-engine.ts (and the card's minimize); screens read it (useCall, useScopeCall). */
export const useCallStore = create<CallState>()(() => initialCallState);
