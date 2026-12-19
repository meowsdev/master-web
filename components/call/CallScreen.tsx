'use client';

import { useEffect, useRef, useState } from 'react';
import { HugeiconsIcon } from '@hugeicons/react';
import {
  ArrowDown01Icon,
  ArrowUp01Icon,
  CallEnd01Icon,
  CallIcon,
  Mic01Icon,
  MicOff01Icon,
  Video01Icon,
  VideoOffIcon,
  VolumeHighIcon,
} from '@hugeicons/core-free-icons';
import { avatarTone } from '@/lib/avatar-tone';
import { callEngine } from '@/lib/call/call-engine';
import type { CallSummary } from '@/lib/call/call-types';
import { useCall } from '@/hooks/useCall';
import { PeerLinkState, useCallStore } from '@/store/useCallStore';
import { useAuthStore } from '@/store/useAuthStore';
import { useT } from '@/lib/i18n';

const roundButton = 'flex size-[44px] shrink-0 cursor-pointer items-center justify-center rounded-full transition-transform hover:scale-105';
const smallRound = 'flex size-[32px] shrink-0 cursor-pointer items-center justify-center rounded-full transition-transform hover:scale-105';
const endButton = 'bg-[#d64545] text-white';
const toggleOn = 'bg-secondary text-ink';
const toggleOff = 'border border-chip bg-white text-ink';

const initial = (name: string) => name.trim().charAt(0).toUpperCase() || '?';

const PEER_STATE_TEXT: Record<PeerLinkState, string | null> = {
  connecting: 'Connecting...',
  connected: null,
  reconnecting: 'Reconnecting...',
  failed: 'Not connected (network problem)',
};

function Avatar({ seed, name, photo, size = 40, isSpeaking = false }: { seed: string; name: string; photo?: string | null; size?: number; isSpeaking?: boolean }) {
  const [brokenSrc, setBrokenSrc] = useState<string | null>(null);
  const ring = isSpeaking ? 'ring-2 ring-primary ring-offset-2 ring-offset-white' : '';
  if (photo && photo !== brokenSrc) {
    return (
      // eslint-disable-next-line @next/next/no-img-element -- photos come from the backend's uploads / any upload host
      <img src={photo} alt="" onError={() => setBrokenSrc(photo)} className={`shrink-0 rounded-full bg-surface object-cover transition-shadow ${ring}`} style={{ width: size, height: size }} />
    );
  }
  return (
    <span className={`flex shrink-0 items-center justify-center rounded-full font-semibold transition-shadow ${avatarTone(seed)} ${ring}`} style={{ width: size, height: size, fontSize: size * 0.4 }}>
      {initial(name)}
    </span>
  );
}

/** mm:ss (h:mm:ss past an hour) since the call started, by the server's clock. */
export function useCallClock(startedAt: string | null | undefined) {
  const clockSkew = useCallStore((state) => state.clockSkew);
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!startedAt) return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [startedAt]);
  if (!startedAt) return null;
  const total = Math.max(0, Math.floor((now + clockSkew - Date.parse(startedAt)) / 1000));
  const two = (value: number) => String(value).padStart(2, '0');
  const hours = Math.floor(total / 3600);
  return hours > 0 ? `${hours}:${two(Math.floor((total % 3600) / 60))}:${two(total % 60)}` : `${two(Math.floor(total / 60))}:${two(total % 60)}`;
}

// One audio context for every "is speaking" meter of the page.
let meterContext: AudioContext | null = null;
const getMeterContext = () => {
  if (typeof window === 'undefined') return null;
  const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;
  meterContext ??= new AudioCtx();
  if (meterContext.state === 'suspended') void meterContext.resume().catch(() => undefined);
  return meterContext;
};

/** true while the stream's sound is above a quiet level (who is talking). */
function useIsSpeaking(stream: MediaStream | null | undefined) {
  const [isSpeaking, setIsSpeaking] = useState(false);
  useEffect(() => {
    if (!stream || stream.getAudioTracks().length === 0) return;
    const ctx = getMeterContext();
    if (!ctx) return;
    let source: MediaStreamAudioSourceNode;
    try {
      source = ctx.createMediaStreamSource(stream);
    } catch {
      return;
    }
    const analyser = ctx.createAnalyser();
    analyser.fftSize = 512;
    source.connect(analyser);
    const samples = new Uint8Array(analyser.fftSize);
    const timer = setInterval(() => {
      analyser.getByteTimeDomainData(samples);
      let peak = 0;
      for (const sample of samples) peak = Math.max(peak, Math.abs(sample - 128));
      setIsSpeaking(peak > 12);
    }, 200);
    return () => {
      clearInterval(timer);
      source.disconnect();
      setIsSpeaking(false);
    };
  }, [stream]);
  return isSpeaking;
}

/** Plays one person's sound. Always mounted while they are in the call, whatever the card shows. */
function RemoteAudio({ stream }: { stream: MediaStream }) {
  const ref = useRef<HTMLAudioElement>(null);
  useEffect(() => {
    const audio = ref.current;
    if (!audio) return;
    if (audio.srcObject !== stream) audio.srcObject = stream;
    void audio.play().catch(() => useCallStore.setState({ audioBlocked: true }));
  }, [stream]);
  return <audio ref={ref} autoPlay data-call-audio className="hidden" />;
}

function VideoTile({ stream, name, seed, photo, isCameraOff, isMine = false }: { stream: MediaStream | null | undefined; name: string; seed: string; photo?: string | null; isCameraOff: boolean; isMine?: boolean }) {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    if (ref.current && stream && ref.current.srcObject !== stream) ref.current.srcObject = stream;
  }, [stream]);
  const hasVideo = Boolean(stream?.getVideoTracks().length) && !isCameraOff;
  return (
    <div className="relative aspect-video overflow-hidden rounded-[10px] bg-ink">
      {/* Muted: sound plays through RemoteAudio, so a hidden or small tile never cuts it. */}
      <video ref={ref} autoPlay playsInline muted className={`size-full object-cover ${isMine ? '-scale-x-100' : ''} ${hasVideo ? '' : 'invisible'}`} />
      {!hasVideo && (
        <span className="absolute inset-0 flex items-center justify-center">
          <Avatar seed={seed} name={name} photo={photo} size={44} />
        </span>
      )}
      <span className="absolute bottom-[6px] left-[6px] max-w-[85%] truncate rounded-[6px] bg-ink/70 px-[6px] py-[2px] text-[12px] font-medium text-white">{name}</span>
    </div>
  );
}

function PersonRow({ socketId }: { socketId: string }) {
  const t = useT();
  const person = useCallStore((state) => state.peers[socketId]);
  const stream = useCallStore((state) => state.remoteStreams[socketId]);
  const linkState = useCallStore((state) => state.peerStates[socketId] ?? 'connecting');
  const isSpeaking = useIsSpeaking(stream);
  if (!person) return null;
  const note = PEER_STATE_TEXT[linkState];
  return (
    <li className="flex items-center gap-[10px]">
      <Avatar seed={person.userId} name={person.name} photo={person.photo} size={32} isSpeaking={isSpeaking && !person.muted} />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[14px] font-medium text-ink">{person.name}</span>
        {note && <span className={`block text-[12px] font-medium ${linkState === 'failed' ? 'text-[#d64545]' : 'text-muted'}`}>{t(note)}</span>}
      </span>
      {person.muted && <HugeiconsIcon icon={MicOff01Icon} size={16} className="text-muted" aria-label={t('Muted')} />}
    </li>
  );
}

/** The viewer as the card shows them: their own name and photo, marked "(you)". */
function useMe() {
  const t = useT();
  const user = useAuthStore((state) => state.user);
  const name = user?.name?.trim() || '';
  return {
    seed: user?.id ?? 'me',
    name: name || 'Y',
    photo: user?.profilePhoto ?? null,
    label: name ? `${name} (${t('you')})` : t('You'),
  };
}

function MeRow() {
  const t = useT();
  const localStream = useCallStore((state) => state.localStream);
  const muted = useCallStore((state) => state.muted);
  const me = useMe();
  const isSpeaking = useIsSpeaking(localStream);
  return (
    <li className="flex items-center gap-[10px]">
      <Avatar seed={me.seed} name={me.name} photo={me.photo} size={32} isSpeaking={isSpeaking && !muted} />
      <span className="min-w-0 flex-1 truncate text-[14px] font-medium text-ink">{me.label}</span>
      {muted && <HugeiconsIcon icon={MicOff01Icon} size={16} className="text-muted" aria-label={t('Muted')} />}
    </li>
  );
}

/*
 * Who this call is with, for the viewer's own card (1-to-1 only): the other person once they are in the call,
 * otherwise whom the caller called (call.peer: the member's name for staff, "Support" for a member) or, on the
 * ringing side, the caller. A group call keeps the scope's title (the order).
 */
function useCallHeading(call: CallSummary): { name: string; photo?: string | null; seed: string } {
  const myId = useAuthStore((state) => state.user?.id);
  const other = useCallStore((state) => Object.values(state.peers)[0]);
  if (call.mode === 'GROUP') return { name: call.title, photo: null, seed: call.scopeId };
  if (other) return { name: other.name, photo: other.photo, seed: other.userId };
  const isMine = call.caller.userId === myId;
  if (!isMine) return { name: call.caller.name, photo: call.caller.photo, seed: call.caller.userId };
  return { name: call.peer?.name ?? call.title, photo: call.peer?.photo ?? null, seed: call.scopeId };
}

function useStatusLine(call: CallSummary, peerName?: string) {
  const t = useT();
  const status = useCallStore((state) => state.status);
  const clock = useCallClock(call.startedAt);
  if (status === 'reconnecting') return t('Reconnecting...');
  if (status === 'connecting') return t('Connecting...');
  if (status === 'outgoing') return call.mode === 'GROUP' ? t('Ringing...') : `${t('Calling')} ${peerName ?? t('Support')}...`;
  return clock ?? t('Connecting...');
}

function CallControls({ size = 'large' }: { size?: 'large' | 'small' }) {
  const t = useT();
  const { hangUp, toggleMute, toggleCamera } = useCall();
  const muted = useCallStore((state) => state.muted);
  const cameraOff = useCallStore((state) => state.cameraOff);
  const canUseCamera = useCallStore((state) => state.call?.kind === 'VIDEO' && !state.noCamera);
  const button = size === 'large' ? roundButton : smallRound;
  const icon = size === 'large' ? 20 : 16;
  return (
    <>
      <button type="button" onClick={toggleMute} aria-label={muted ? t('Unmute') : t('Mute')} title={muted ? t('Mic on') : t('Mic off')} className={`${button} ${muted ? toggleOn : toggleOff}`}>
        <HugeiconsIcon icon={muted ? MicOff01Icon : Mic01Icon} size={icon} />
      </button>
      {canUseCamera && (
        <button type="button" onClick={toggleCamera} aria-label={cameraOff ? t('Camera on') : t('Camera off')} title={cameraOff ? t('Camera on') : t('Camera off')} className={`${button} ${cameraOff ? toggleOn : toggleOff}`}>
          <HugeiconsIcon icon={cameraOff ? VideoOffIcon : Video01Icon} size={icon} />
        </button>
      )}
      <button type="button" onClick={hangUp} aria-label={t('End call')} title={t('End call')} className={`${button} ${endButton}`}>
        <HugeiconsIcon icon={CallEnd01Icon} size={size === 'large' ? 22 : 16} />
      </button>
    </>
  );
}

function ActiveCallCard({ call }: { call: CallSummary }) {
  const t = useT();
  const peers = useCallStore((state) => state.peers);
  const remoteStreams = useCallStore((state) => state.remoteStreams);
  const localStream = useCallStore((state) => state.localStream);
  const cameraOff = useCallStore((state) => state.cameraOff);
  const heading = useCallHeading(call);
  const statusLine = useStatusLine(call, heading.name);
  const others = Object.values(peers);
  const isVideo = call.kind === 'VIDEO';
  const me = useMe();

  return (
    <div role="dialog" aria-label={t('Call')} className={`${isVideo ? 'w-[420px]' : 'w-[340px]'} max-w-[calc(100vw-32px)] rounded-[16px] border border-line bg-white p-[16px] shadow-lg`}>
      <div className="flex items-center gap-[12px]">
        <Avatar seed={heading.seed} name={heading.name} photo={heading.photo} size={44} />
        <div className="min-w-0 flex-1">
          <p className="truncate text-[15px] font-semibold text-ink">{heading.name}</p>
          <p className="text-[13px] font-medium text-muted">
            {statusLine}
            {call.mode === 'GROUP' && ` · ${others.length + 1} people`}
          </p>
        </div>
        <button type="button" onClick={() => useCallStore.setState({ minimized: true })} aria-label={t('Minimize')} title={t('Minimize')} className={`${smallRound} ${toggleOff}`}>
          <HugeiconsIcon icon={ArrowUp01Icon} size={16} />
        </button>
      </div>

      {isVideo ? (
        <div className="mt-[12px] grid grid-cols-2 gap-[6px]">
          <VideoTile stream={localStream} name={me.label} seed={me.seed} photo={me.photo} isCameraOff={cameraOff} isMine />
          {others.map((person) => (
            <VideoTile key={person.socketId} stream={remoteStreams[person.socketId]} name={person.name} seed={person.userId} photo={person.photo} isCameraOff={person.cameraOff} />
          ))}
        </div>
      ) : (
        <ul className="-mx-[4px] mt-[8px] flex max-h-[228px] flex-col gap-[8px] overflow-y-auto p-[4px]">
          <MeRow />
          {others.map((person) => (
            <PersonRow key={person.socketId} socketId={person.socketId} />
          ))}
        </ul>
      )}

      <div className="mt-[16px] flex items-center justify-center gap-[16px]">
        <CallControls />
      </div>
    </div>
  );
}

/** The call shrunk to a bar: still on top, still showing the time, mute and end. */
function MinimizedCallBar({ call }: { call: CallSummary }) {
  const t = useT();
  const heading = useCallHeading(call);
  const statusLine = useStatusLine(call, heading.name);
  const count = useCallStore((state) => Object.keys(state.peers).length + 1);
  return (
    <div role="dialog" aria-label={t('Call')} className="flex w-[340px] max-w-[calc(100vw-32px)] items-center gap-[8px] rounded-full border border-line bg-white py-[6px] pl-[14px] pr-[6px] shadow-lg">
      <span className="size-[10px] shrink-0 animate-pulse rounded-full bg-primary" />
      <button type="button" onClick={() => useCallStore.setState({ minimized: false })} className="min-w-0 flex-1 cursor-pointer text-left" title={t('Expand')}>
        <span className="block truncate text-[13px] font-semibold text-ink">{heading.name}</span>
        <span className="block text-[12px] font-medium text-muted">
          {statusLine}
          {call.mode === 'GROUP' && ` · ${count} people`}
        </span>
      </button>
      <button type="button" onClick={() => useCallStore.setState({ minimized: false })} aria-label={t('Expand')} title={t('Expand')} className={`${smallRound} ${toggleOff}`}>
        <HugeiconsIcon icon={ArrowDown01Icon} size={16} />
      </button>
      <CallControls size="small" />
    </div>
  );
}

function IncomingCard({ call }: { call: CallSummary }) {
  const t = useT();
  const { joinCall, declineCall } = useCall();
  return (
    <div role="alertdialog" aria-label={t('Incoming call')} className="flex w-[340px] max-w-[calc(100vw-32px)] items-center gap-[12px] rounded-[16px] border border-line bg-white p-[14px] shadow-lg">
      <Avatar seed={call.caller.userId} name={call.caller.name} photo={call.caller.photo} size={44} />
      <div className="min-w-0 flex-1">
        <p className="truncate text-[15px] font-semibold text-ink">{call.caller.name}</p>
        <p className="truncate text-[13px] font-medium text-muted">
          {call.kind === 'VIDEO' ? t('Video call') : t('Audio call')}
          {call.mode === 'GROUP' ? ` · ${t('Group')} · ${call.title}` : ` · ${call.title}`}
        </p>
      </div>
      <button type="button" onClick={() => declineCall(call.id)} aria-label={t('Decline')} title={t('Decline')} className={`${roundButton} ${endButton} size-[40px]`}>
        <HugeiconsIcon icon={CallEnd01Icon} size={18} />
      </button>
      <button type="button" onClick={() => void joinCall(call)} aria-label={t('Answer')} title={t('Answer')} className={`${roundButton} size-[40px] animate-pulse bg-primary text-white`}>
        <HugeiconsIcon icon={call.kind === 'VIDEO' ? Video01Icon : CallIcon} size={18} />
      </button>
    </div>
  );
}

/** A soft repeating tone while a call rings (incoming) or waits for an answer (outgoing); phones also vibrate. */
function useRingTone(kind: 'incoming' | 'outgoing' | null) {
  useEffect(() => {
    if (!kind || typeof window === 'undefined') return;
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const beep = () => {
      if (kind === 'incoming') navigator.vibrate?.([400, 200, 400]);
      const notes = kind === 'incoming' ? [880, 660, 880, 660] : [440];
      notes.forEach((frequency, index) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const at = ctx.currentTime + index * 0.18;
        osc.frequency.setValueAtTime(frequency, at);
        gain.gain.setValueAtTime(kind === 'incoming' ? 0.18 : 0.08, at);
        gain.gain.exponentialRampToValueAtTime(0.01, at + (kind === 'incoming' ? 0.16 : 0.9));
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(at);
        osc.stop(at + (kind === 'incoming' ? 0.17 : 0.95));
      });
    };
    beep();
    const timer = setInterval(beep, kind === 'incoming' ? 1800 : 3000);
    return () => {
      clearInterval(timer);
      navigator.vibrate?.(0);
      void ctx.close().catch(() => undefined);
    };
  }, [kind]);
}

/*
 * The app's one call screen (docs/calls.md), mounted once in app/page.tsx. Always on top of everything (panels,
 * dialogs), top right, so the chat stays usable during a call: incoming calls (answer / decline), the running call
 * (time talked, people, who is speaking, mute, camera, end), shrinkable to a bar but never hidden, and why a call
 * ended, for a moment. The call's sound plays from hidden <audio> elements outside the card.
 */
export function CallScreen() {
  const t = useT();
  const incoming = useCallStore((state) => state.incoming);
  const status = useCallStore((state) => state.status);
  const call = useCallStore((state) => state.call);
  const minimized = useCallStore((state) => state.minimized);
  const endedReason = useCallStore((state) => state.endedReason);
  const audioBlocked = useCallStore((state) => state.audioBlocked);
  const remoteStreams = useCallStore((state) => state.remoteStreams);
  const ringing = incoming.at(-1) ?? null;
  const isInCall = Boolean(call) && status !== 'idle' && status !== 'ended';

  useRingTone(ringing && !isInCall ? 'incoming' : status === 'outgoing' ? 'outgoing' : null);

  if (!ringing && status === 'idle') return null;
  return (
    <>
      {Object.entries(remoteStreams).map(([socketId, stream]) => (
        <RemoteAudio key={socketId} stream={stream} />
      ))}
      <div className="pointer-events-none fixed right-[16px] top-[16px] z-[1000] flex flex-col items-end gap-[8px] [&>*]:pointer-events-auto">
        {status === 'ended' && endedReason && (
          <div className="w-[340px] max-w-[calc(100vw-32px)] rounded-[16px] border border-line bg-white px-[16px] py-[12px] text-[14px] font-semibold text-ink shadow-lg">{t(endedReason)}</div>
        )}
        {isInCall && call && audioBlocked && (
          <button type="button" onClick={() => callEngine.resumeAudio()} className="flex h-[40px] cursor-pointer items-center gap-[8px] rounded-[10px] bg-primary px-[16px] text-[14px] font-semibold text-white shadow-lg hover:bg-primary/90">
            <HugeiconsIcon icon={VolumeHighIcon} size={18} />
            {t('Turn on sound')}
          </button>
        )}
        {isInCall && call && (minimized ? <MinimizedCallBar call={call} /> : <ActiveCallCard call={call} />)}
        {/* While in a call, a second call still shows so it can be declined (answering needs hanging up first). */}
        {ringing && <IncomingCard call={ringing} />}
      </div>
    </>
  );
}
