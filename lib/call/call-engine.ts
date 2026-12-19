import type { Socket } from 'socket.io-client';
import { toast } from 'sonner';
import { translate } from '@/lib/i18n';
import { apiClient } from '@/lib/axios';
import { getChatSocket } from '@/lib/socket';
import { initialCallState, PeerLinkState, useCallStore } from '@/store/useCallStore';
import {
  CALL_EVENTS,
  CALL_REQUESTS,
  CallAck,
  CallEndReason,
  CallParticipant,
  CallScope,
  CallScopeUpdate,
  CallSignal,
  CallSummary,
  CallTarget,
  scopeKey,
} from './call-types';

/*
 * The one call engine of the web app (docs/calls.md). Pages never use it directly: they call useCall().
 *
 * WebRTC "mesh": one RTCPeerConnection ("link") to every other tab in the call. The newcomer sends the offers to
 * everyone already in; the others answer. The server only passes offers, answers and ICE candidates between tabs
 * (socket `call:signal`); audio and video go straight between the browsers (or through TURN).
 *
 * Staying up:
 * - a link that drops is repaired: ICE restart first, then a brand-new link ("fresh" offer); the side that offered
 *   repairs quickly, the other side only if that did not happen;
 * - two offers crossing (both sides repairing at once) are settled the standard way: the "polite" side (lower
 *   socket id) gives way;
 * - every link handles its signals one at a time (a queue), so an ICE candidate never races its offer;
 * - when this tab's socket drops, the call stays on screen ("reconnecting"), media keeps flowing if it can, and the
 *   tab rejoins the same call as soon as the socket is back (the server keeps its place for 20 seconds).
 */

const ACK_TIMEOUT_MS = 10_000;
const ENDED_SCREEN_MS = 2_500;
const ICE_CACHE_MS = 60 * 60 * 1000;
/** The offering side starts repairing a link this long after it dropped; the answering side waits longer. */
const REPAIR_DELAY_OFFERER_MS = 2_500;
const REPAIR_DELAY_ANSWERER_MS = 12_000;
/** Then it checks again this often, up to MAX_REPAIRS times (ICE restarts first, then new links). */
const REPAIR_RECHECK_MS = 8_000;
const ICE_RESTARTS_BEFORE_REBUILD = 2;
const MAX_REPAIRS = 6;
/** How long a dropped socket may take to come back before this tab gives up on the call. */
const REJOIN_TIMEOUT_MS = 30_000;
const FALLBACK_ICE: RTCIceServer[] = [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302'] }];

type FinishReason = CallEndReason | 'failed' | 'disconnected';
const END_TEXT: Record<FinishReason, string> = {
  ended: 'Call ended',
  cancelled: 'Call cancelled',
  'no-answer': 'Nobody answered',
  declined: 'The call was declined',
  moved: 'The call is running in another tab',
  failed: 'The call could not be made',
  disconnected: 'Disconnected, call ended',
};

interface PeerLink {
  pc: RTCPeerConnection;
  /** This side sent the last offer (it repairs first). */
  isOfferer: boolean;
  /** Signals of this link, one after another. */
  queue: Promise<void>;
  /** ICE candidates that came before the description they belong to. */
  pending: RTCIceCandidateInit[];
  repairTimer?: ReturnType<typeof setTimeout>;
  repairs: number;
}

const set = useCallStore.setState;
const get = useCallStore.getState;

class CallEngine {
  private socket: Socket | null = null;
  private links = new Map<string, PeerLink>();
  private iceServers: { list: RTCIceServer[]; at: number } | null = null;
  private endedTimer: ReturnType<typeof setTimeout> | null = null;
  private rejoinTimer: ReturnType<typeof setTimeout> | null = null;
  /** People whose audio connected at least once (a drop then reads "reconnecting", never-connected "connecting"). */
  private everConnected = new Set<string>();

  /** Listen on the app's chat socket (useCallSignals does this once). Returns the cleanup. */
  bind(socket: Socket) {
    this.socket = socket;
    const handlers: Array<[string, (...args: never[]) => unknown]> = [
      [CALL_EVENTS.incoming, this.onIncoming],
      [CALL_EVENTS.ringStop, this.onRingStop],
      [CALL_EVENTS.participantJoined, this.onParticipantJoined],
      [CALL_EVENTS.participantLeft, this.onParticipantLeft],
      [CALL_EVENTS.media, this.onMedia],
      [CALL_EVENTS.signal, this.onSignal],
      [CALL_EVENTS.ended, this.onEnded],
      [CALL_EVENTS.scopeUpdate, this.onScopeUpdate],
      ['disconnect', this.onSocketDisconnect],
      ['connect', this.onSocketConnect],
    ];
    for (const [event, handler] of handlers) socket.on(event, handler as (...args: unknown[]) => void);
    return () => {
      for (const [event, handler] of handlers) socket.off(event, handler as (...args: unknown[]) => void);
      if (this.socket === socket) this.socket = null;
    };
  }

  /** Call from a place: an order's chat (group) or a support thread (1-to-1). Throws a Bangla message on failure. */
  async start(target: CallTarget) {
    if (this.isBusy()) throw new Error(translate('You are already on a call'));
    const kind = target.kind ?? 'AUDIO';
    set({ status: 'connecting', endedReason: null, minimized: false });
    try {
      await Promise.all([this.openMedia(kind === 'VIDEO'), this.loadIceServers()]);
      const result = await this.request<{ call: CallSummary; peers: CallParticipant[] }>(CALL_REQUESTS.start, { ...target, kind });
      this.enterCall(result.call, result.peers);
    } catch (err) {
      this.cleanup();
      throw err;
    }
  }

  /** Answer a ringing call, or join a group call that is running (also a call missed earlier). */
  async join(call: Pick<CallSummary, 'id' | 'kind'>) {
    if (get().call?.id === call.id && this.isBusy()) return;
    if (this.isBusy()) throw new Error(translate('End the call you are on first'));
    set((state) => ({ status: 'connecting', endedReason: null, minimized: false, incoming: state.incoming.filter((c) => c.id !== call.id) }));
    try {
      await Promise.all([this.openMedia(call.kind === 'VIDEO'), this.loadIceServers()]);
      const result = await this.request<{ call: CallSummary; peers: CallParticipant[] }>(CALL_REQUESTS.join, { callId: call.id });
      this.enterCall(result.call, result.peers);
    } catch (err) {
      this.cleanup();
      throw err;
    }
  }

  decline(callId: string) {
    set((state) => ({ incoming: state.incoming.filter((c) => c.id !== callId) }));
    void this.request(CALL_REQUESTS.decline, { callId }).catch(() => undefined);
  }

  hangUp() {
    const call = get().call;
    if (!call) return;
    void this.request(CALL_REQUESTS.leave, { callId: call.id }).catch(() => undefined);
    this.finish('ended');
  }

  toggleMute() {
    const muted = !get().muted;
    get().localStream?.getAudioTracks().forEach((track) => (track.enabled = !muted));
    set({ muted });
    this.sendMedia();
  }

  toggleCamera() {
    const tracks = get().localStream?.getVideoTracks() ?? [];
    if (tracks.length === 0) return;
    const cameraOff = !get().cameraOff;
    tracks.forEach((track) => (track.enabled = !cameraOff));
    set({ cameraOff });
    this.sendMedia();
  }

  /** The GROUP call running in a place (for the "Ongoing call · Join" bar), or null. Also kept in the store. */
  async activeIn(target: Pick<CallTarget, 'scope' | 'scopeId'>) {
    const result = await this.request<{ call: CallSummary | null }>(CALL_REQUESTS.active, target);
    this.onScopeUpdate({ scope: target.scope, scopeId: target.scopeId, call: result.call });
    return result.call;
  }

  /**
   * Every running call of a scope I may see (staff: all orders, without ringing; others: the calls they were told
   * about), put in place of what the store knew for that scope. Later changes arrive as `call:scope-update`.
   */
  async activeList(scope: CallScope) {
    const result = await this.request<{ calls: CallSummary[] }>(CALL_REQUESTS.activeList, { scope });
    const calls = Array.isArray(result.calls) ? result.calls : [];
    if (calls[0]) this.noteClock(calls[0]);
    set((state) => {
      const scopeCalls = Object.fromEntries(Object.entries(state.scopeCalls).filter(([, call]) => call.scope !== scope));
      for (const call of calls) scopeCalls[scopeKey(call.scope, call.scopeId)] = call;
      return { scopeCalls };
    });
    return calls;
  }

  /** The person tapped "Turn on sound" after the browser blocked the call's sound. */
  resumeAudio() {
    set({ audioBlocked: false });
    document.querySelectorAll<HTMLAudioElement>('audio[data-call-audio]').forEach((audio) => {
      void audio.play().catch(() => set({ audioBlocked: true }));
    });
  }

  // ---- socket events -------------------------------------------------------------------------------------------

  private onIncoming = (call: CallSummary) => {
    this.noteClock(call);
    if (get().call?.id === call.id) return;
    set((state) => ({ incoming: [...state.incoming.filter((c) => c.id !== call.id), call] }));
  };

  private onRingStop = ({ callId, reason }: { callId: string; reason: string }) => {
    const missed = get().incoming.find((c) => c.id === callId);
    set((state) => ({ incoming: state.incoming.filter((c) => c.id !== callId) }));
    // Did not pick up in time, but the group call goes on: offer to join (the chat shows the same in its bar).
    if (reason === 'timeout' && missed?.mode === 'GROUP' && get().call?.id !== callId) {
      toast(translate('Missed call'), {
        description: `${missed.title}: ${translate('the call is still running')}`,
        duration: 15_000,
        action: { label: translate('Join'), onClick: () => void this.join(missed).catch((err: Error) => toast.error(err.message)) },
      });
    }
  };

  private onParticipantJoined = ({ callId, participant, call }: { callId: string; participant: CallParticipant; call: CallSummary }) => {
    if (get().call?.id !== callId) return;
    this.noteClock(call);
    // They send the offer; this side waits and answers.
    set((state) => ({
      call,
      status: state.status === 'reconnecting' ? 'reconnecting' : 'active',
      peers: { ...state.peers, [participant.socketId]: participant },
      peerStates: { ...state.peerStates, [participant.socketId]: 'connecting' },
    }));
  };

  private onParticipantLeft = ({ callId, socketId, call }: { callId: string; socketId: string; call: CallSummary }) => {
    if (get().call?.id !== callId) return;
    this.dropPeer(socketId);
    set({ call });
  };

  private onMedia = ({ callId, socketId, muted, cameraOff }: { callId: string; socketId: string; muted: boolean; cameraOff: boolean }) => {
    if (get().call?.id !== callId) return;
    set((state) => (state.peers[socketId] ? { peers: { ...state.peers, [socketId]: { ...state.peers[socketId], muted, cameraOff } } } : {}));
  };

  private onSignal = ({ callId, fromSocketId, signal }: { callId: string; fromSocketId: string; signal: CallSignal }) => {
    if (get().call?.id !== callId) return;
    const existing = this.links.get(fromSocketId);

    if (signal.type === 'offer' && signal.sdp) {
      // Both sides offered at once: the polite side (lower socket id) gives way, the other ignores this offer.
      const isPolite = (this.socket?.id ?? '') < fromSocketId;
      if (existing && existing.pc.signalingState === 'have-local-offer' && !isPolite) return;
      const link = !existing || signal.fresh || existing.pc.connectionState === 'closed' ? this.createLink(fromSocketId, false) : existing;
      const sdp = signal.sdp;
      this.run(link, async () => {
        if (link.pc.signalingState === 'have-local-offer') await link.pc.setLocalDescription({ type: 'rollback' });
        await link.pc.setRemoteDescription({ type: 'offer', sdp });
        await this.flushCandidates(link);
        await link.pc.setLocalDescription(await link.pc.createAnswer());
        link.isOfferer = false;
        this.sendSignal(fromSocketId, { type: 'answer', sdp: link.pc.localDescription?.sdp });
      });
      return;
    }

    if (!existing) return;
    if (signal.type === 'answer' && signal.sdp) {
      const sdp = signal.sdp;
      this.run(existing, async () => {
        // An answer to an offer this side already gave up (crossing offers) is old news.
        if (existing.pc.signalingState !== 'have-local-offer') return;
        await existing.pc.setRemoteDescription({ type: 'answer', sdp });
        await this.flushCandidates(existing);
      });
    } else if (signal.type === 'candidate' && signal.candidate) {
      const candidate = signal.candidate;
      this.run(existing, async () => {
        if (!existing.pc.remoteDescription) existing.pending.push(candidate);
        else await existing.pc.addIceCandidate(candidate).catch(() => undefined);
      });
    }
  };

  private onEnded = ({ callId, reason }: { callId: string; reason: CallEndReason }) => {
    set((state) => ({ incoming: state.incoming.filter((c) => c.id !== callId) }));
    if (get().call?.id === callId) this.finish(reason);
  };

  private onScopeUpdate = ({ scope, scopeId, call }: CallScopeUpdate) => {
    if (call) this.noteClock(call);
    set((state) => {
      const scopeCalls = { ...state.scopeCalls };
      if (call) scopeCalls[scopeKey(scope, scopeId)] = call;
      else delete scopeCalls[scopeKey(scope, scopeId)];
      return { scopeCalls };
    });
  };

  // The socket dropped: keep the call (media may still flow) and come back into it when the socket returns.
  private onSocketDisconnect = (reason: string) => {
    set({ incoming: [] });
    if (!get().call || !this.isBusy()) return;
    if (reason === 'io client disconnect') {
      this.finish('ended');
      return;
    }
    set({ status: 'reconnecting' });
    if (this.rejoinTimer) clearTimeout(this.rejoinTimer);
    this.rejoinTimer = setTimeout(() => {
      if (get().status === 'reconnecting') this.finish('disconnected');
    }, REJOIN_TIMEOUT_MS);
  };

  private onSocketConnect = () => {
    const call = get().call;
    if (!call || get().status !== 'reconnecting') return;
    this.request<{ call: CallSummary; peers: CallParticipant[] }>(CALL_REQUESTS.join, { callId: call.id })
      .then((result) => {
        if (this.rejoinTimer) clearTimeout(this.rejoinTimer);
        this.rejoinTimer = null;
        this.enterCall(result.call, result.peers);
        this.sendMedia();
      })
      .catch(() => this.finish('ended'));
  };

  // ---- WebRTC --------------------------------------------------------------------------------------------------

  private enterCall(call: CallSummary, peers: CallParticipant[]) {
    this.noteClock(call);
    // Coming back after a reconnect: the old links belonged to the old socket.
    for (const socketId of [...this.links.keys()]) this.closeLink(socketId);
    set({
      call,
      peers: Object.fromEntries(peers.map((peer) => [peer.socketId, peer])),
      peerStates: Object.fromEntries(peers.map((peer) => [peer.socketId, 'connecting' as PeerLinkState])),
      remoteStreams: {},
      status: peers.length > 0 || call.startedAt ? 'active' : 'outgoing',
    });
    // The newcomer offers to everyone already in.
    for (const peer of peers) this.offerTo(peer.socketId);
  }

  /** A new link to one tab, with this side's offer. `fresh`: it replaces a link that could not be repaired. */
  private offerTo(socketId: string, fresh = false) {
    const link = this.createLink(socketId, true);
    this.run(link, async () => {
      await link.pc.setLocalDescription(await link.pc.createOffer());
      this.sendSignal(socketId, { type: 'offer', sdp: link.pc.localDescription?.sdp, fresh });
    });
    return link;
  }

  private createLink(socketId: string, isOfferer: boolean): PeerLink {
    this.closeLink(socketId);
    const pc = new RTCPeerConnection({ iceServers: this.iceServers?.list ?? FALLBACK_ICE });
    const link: PeerLink = { pc, isOfferer, queue: Promise.resolve(), pending: [], repairs: 0 };
    this.links.set(socketId, link);

    const local = get().localStream;
    local?.getTracks().forEach((track) => pc.addTrack(track, local));
    // A video call without my camera: still receive theirs.
    if (isOfferer && get().call?.kind === 'VIDEO' && !local?.getVideoTracks().length) pc.addTransceiver('video', { direction: 'recvonly' });

    const isCurrent = () => this.links.get(socketId) === link;
    pc.onicecandidate = (event) => {
      if (event.candidate && isCurrent()) this.sendSignal(socketId, { type: 'candidate', candidate: event.candidate.toJSON() });
    };
    pc.ontrack = (event) => {
      if (isCurrent()) this.addRemoteTrack(socketId, event.track);
    };
    pc.onconnectionstatechange = () => {
      if (isCurrent()) this.onLinkState(socketId, link);
    };
    return link;
  }

  private onLinkState(socketId: string, link: PeerLink) {
    const state = link.pc.connectionState;
    if (state === 'connected') {
      if (link.repairTimer) clearTimeout(link.repairTimer);
      link.repairTimer = undefined;
      link.repairs = 0;
      this.everConnected.add(socketId);
      this.setPeerState(socketId, 'connected');
      if (get().status === 'connecting' || get().status === 'outgoing') set({ status: 'active' });
      void this.logRoute(socketId, link);
    } else if (state === 'disconnected' || state === 'failed') {
      this.setPeerState(socketId, this.everConnected.has(socketId) ? 'reconnecting' : 'connecting');
      this.scheduleRepair(socketId, link.isOfferer ? REPAIR_DELAY_OFFERER_MS : REPAIR_DELAY_ANSWERER_MS);
    }
  }

  private scheduleRepair(socketId: string, delay: number) {
    const link = this.links.get(socketId);
    if (!link || link.repairTimer) return;
    link.repairTimer = setTimeout(() => {
      link.repairTimer = undefined;
      if (this.links.get(socketId) !== link || link.pc.connectionState === 'connected') return;
      // While this tab's own socket is down, signals cannot get through: the rejoin rebuilds every link anyway.
      if (get().status === 'reconnecting') return;
      this.repair(socketId, link);
    }, delay);
  }

  /** ICE restart on the same link first; if that does not help, a brand-new link. Gives up after MAX_REPAIRS. */
  private repair(socketId: string, link: PeerLink) {
    const attempt = link.repairs + 1;
    if (attempt > MAX_REPAIRS) {
      this.setPeerState(socketId, 'failed');
      console.warn(
        '[call] Audio could not connect to this person after every repair. Usually two networks that cannot reach each other ' +
          'directly (mobile data, strict routers): a TURN server is needed (docs/calls.md §6).',
      );
      return;
    }
    if (attempt <= ICE_RESTARTS_BEFORE_REBUILD && link.pc.signalingState === 'stable') {
      link.repairs = attempt;
      link.isOfferer = true;
      this.run(link, async () => {
        await link.pc.setLocalDescription(await link.pc.createOffer({ iceRestart: true }));
        this.sendSignal(socketId, { type: 'offer', sdp: link.pc.localDescription?.sdp });
      });
      this.scheduleRepair(socketId, REPAIR_RECHECK_MS);
      return;
    }
    const fresh = this.offerTo(socketId, true);
    fresh.repairs = attempt;
    this.scheduleRepair(socketId, REPAIR_RECHECK_MS);
  }

  /**
   * Which way the audio goes, in the browser console: host / srflx = straight between the two (STUN), relay = through
   * the TURN server. Lets the owner check that TURN works (docs/calls.md §6).
   */
  private async logRoute(socketId: string, link: PeerLink) {
    try {
      const stats = await link.pc.getStats();
      let localId: string | undefined;
      let remoteId: string | undefined;
      stats.forEach((report) => {
        if (report.type === 'transport' && report.selectedCandidatePairId) {
          const pair = stats.get(report.selectedCandidatePairId);
          localId = pair?.localCandidateId;
          remoteId = pair?.remoteCandidateId;
        }
      });
      const local = localId ? stats.get(localId) : undefined;
      const remote = remoteId ? stats.get(remoteId) : undefined;
      const name = get().peers[socketId]?.name ?? socketId;
      console.info(`[call] Audio connected with ${name}: me=${local?.candidateType ?? '?'} (${local?.protocol ?? '?'}), them=${remote?.candidateType ?? '?'}`);
    } catch {
      // Only a diagnostic.
    }
  }

  private addRemoteTrack(socketId: string, track: MediaStreamTrack) {
    // A new stream object each time, so the <audio>/<video> elements pick the new track up.
    const kept = (get().remoteStreams[socketId]?.getTracks() ?? []).filter((t) => t.kind !== track.kind && t.readyState === 'live');
    set((state) => ({ remoteStreams: { ...state.remoteStreams, [socketId]: new MediaStream([...kept, track]) } }));
  }

  private async flushCandidates(link: PeerLink) {
    const queued = link.pending.splice(0);
    for (const candidate of queued) await link.pc.addIceCandidate(candidate).catch(() => undefined);
  }

  /** Runs one signalling step of a link after the previous one finished. A failure is logged, never thrown. */
  private run(link: PeerLink, step: () => Promise<void>) {
    link.queue = link.queue.then(step).catch((err: unknown) => console.warn('Call signalling step failed', err));
  }

  private setPeerState(socketId: string, state: PeerLinkState) {
    set((current) => (current.peers[socketId] ? { peerStates: { ...current.peerStates, [socketId]: state } } : {}));
  }

  private closeLink(socketId: string) {
    const link = this.links.get(socketId);
    if (!link) return;
    if (link.repairTimer) clearTimeout(link.repairTimer);
    this.links.delete(socketId);
    link.pc.onicecandidate = null;
    link.pc.ontrack = null;
    link.pc.onconnectionstatechange = null;
    link.pc.close();
  }

  private dropPeer(socketId: string) {
    this.closeLink(socketId);
    this.everConnected.delete(socketId);
    set((state) => {
      const peers = { ...state.peers };
      const peerStates = { ...state.peerStates };
      const remoteStreams = { ...state.remoteStreams };
      delete peers[socketId];
      delete peerStates[socketId];
      delete remoteStreams[socketId];
      return { peers, peerStates, remoteStreams };
    });
  }

  /** Microphone (and camera for a video call). A camera that cannot start leaves a working audio call. */
  private async openMedia(withVideo: boolean) {
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      throw new Error(translate('This browser cannot make calls (HTTPS is needed)'));
    }
    const audio: MediaTrackConstraints = { echoCancellation: true, noiseSuppression: true, autoGainControl: true };
    if (withVideo) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio, video: { width: { ideal: 640 }, height: { ideal: 360 }, frameRate: { ideal: 24 } } });
        set({ localStream: stream, muted: false, cameraOff: false, noCamera: false });
        return;
      } catch {
        toast.info(translate('The camera could not start; the call is audio only'));
      }
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio });
      set({ localStream: stream, muted: false, cameraOff: true, noCamera: withVideo });
    } catch (err) {
      const name = err instanceof DOMException ? err.name : '';
      if (name === 'NotFoundError') throw new Error(translate('No microphone was found'));
      if (name === 'NotReadableError') throw new Error(translate('Another app is using the microphone'));
      throw new Error(translate('Allow microphone access (the padlock next to the browser address bar)'));
    }
  }

  private async loadIceServers(): Promise<void> {
    if (this.iceServers && Date.now() - this.iceServers.at < ICE_CACHE_MS) return;
    try {
      const { data } = await apiClient.get<{ iceServers: RTCIceServer[] }>('/calls/ice-servers');
      this.iceServers = { list: data.iceServers?.length ? data.iceServers : FALLBACK_ICE, at: Date.now() };
    } catch {
      // STUN alone still connects most calls; try the list again next call.
    }
  }

  // ---- helpers -------------------------------------------------------------------------------------------------

  private isBusy() {
    const { status } = get();
    return status !== 'idle' && status !== 'ended';
  }

  private noteClock(call: CallSummary) {
    const serverNow = Date.parse(call.serverNow);
    if (Number.isFinite(serverNow)) set({ clockSkew: serverNow - Date.now() });
  }

  private sendSignal(toSocketId: string, signal: CallSignal) {
    const call = get().call;
    if (!call) return;
    void this.request(CALL_REQUESTS.signal, { callId: call.id, toSocketId, signal }).catch(() => undefined);
  }

  private sendMedia() {
    const { call, muted, cameraOff } = get();
    if (call) void this.request(CALL_REQUESTS.media, { callId: call.id, muted, cameraOff }).catch(() => undefined);
  }

  private async request<T extends object>(event: string, payload: unknown): Promise<T> {
    const socket = this.socket ?? getChatSocket();
    if (!socket) throw new Error('Log in and try again');
    let ack: CallAck<T>;
    try {
      ack = (await socket.timeout(ACK_TIMEOUT_MS).emitWithAck(event, payload)) as CallAck<T>;
    } catch {
      throw new Error('The server could not be reached, try again');
    }
    if (!ack?.ok) throw new Error((ack as { error?: string })?.error || END_TEXT.failed);
    return ack;
  }

  /** Close everything and show why the call ended for a moment. */
  private finish(reason: FinishReason) {
    this.cleanup();
    set({ status: 'ended', endedReason: END_TEXT[reason] });
    if (this.endedTimer) clearTimeout(this.endedTimer);
    this.endedTimer = setTimeout(() => {
      if (get().status === 'ended') set({ status: 'idle', endedReason: null });
    }, ENDED_SCREEN_MS);
  }

  private cleanup() {
    if (this.rejoinTimer) clearTimeout(this.rejoinTimer);
    this.rejoinTimer = null;
    for (const socketId of [...this.links.keys()]) this.closeLink(socketId);
    this.everConnected.clear();
    get().localStream?.getTracks().forEach((track) => track.stop());
    const { incoming, scopeCalls, clockSkew } = get();
    set({ ...initialCallState, incoming, scopeCalls, clockSkew });
  }
}

/** The app has one engine (one call at a time per tab). */
export const callEngine = new CallEngine();
