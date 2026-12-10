'use client';

import { useEffect, useRef } from 'react';

/*
 * The live sound bars while a voice message is being recorded (WhatsApp / Messenger style): the newest level enters
 * on the right and the older ones move left, so it is plain that the microphone is hearing something.
 *
 * The bars are set straight on the DOM nodes inside one animation frame loop, not through React state, so a long
 * recording never re-renders the chat. The microphone's own stream is read through an AnalyserNode; nothing is
 * recorded here (useVoiceRecorder does that) and the stream is left open for it.
 */
const BAR_COUNT = 32;
/** Quiet room: the bars still breathe a little instead of lying flat. */
const MIN_SCALE = 0.12;

export function VoiceWaveform({ stream }: { stream: MediaStream | null }) {
  const barsRef = useRef<Array<HTMLSpanElement | null>>([]);

  useEffect(() => {
    if (!stream || stream.getAudioTracks().length === 0) return;
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    const context = new AudioCtx();
    void context.resume().catch(() => undefined);
    let source: MediaStreamAudioSourceNode;
    try {
      source = context.createMediaStreamSource(stream);
    } catch {
      void context.close().catch(() => undefined);
      return;
    }
    const analyser = context.createAnalyser();
    analyser.fftSize = 512;
    source.connect(analyser);
    const samples = new Uint8Array(analyser.fftSize);
    const levels = new Array<number>(BAR_COUNT).fill(MIN_SCALE);
    let frame = 0;
    let last = 0;

    const draw = (now: number) => {
      frame = requestAnimationFrame(draw);
      // About 16 new bars a second: fast enough to follow a voice, slow enough to read.
      if (now - last < 60) return;
      last = now;
      analyser.getByteTimeDomainData(samples);
      let peak = 0;
      for (const sample of samples) peak = Math.max(peak, Math.abs(sample - 128));
      // 0-128 from the analyser, eased so a normal speaking voice fills most of the height.
      levels.shift();
      levels.push(Math.min(1, MIN_SCALE + Math.sqrt(peak / 90)));
      for (let index = 0; index < BAR_COUNT; index += 1) {
        const bar = barsRef.current[index];
        if (bar) bar.style.transform = `scaleY(${levels[index]})`;
      }
    };
    frame = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(frame);
      source.disconnect();
      analyser.disconnect();
      void context.close().catch(() => undefined);
    };
  }, [stream]);

  return (
    <span aria-hidden className="flex h-[22px] min-w-0 flex-1 items-center gap-[2px] overflow-hidden">
      {Array.from({ length: BAR_COUNT }, (_, index) => (
        <span
          key={index}
          ref={(node) => {
            barsRef.current[index] = node;
          }}
          className="h-full w-[3px] shrink-0 origin-center rounded-full bg-primary/70 transition-transform duration-75 ease-out"
          style={{ transform: `scaleY(${MIN_SCALE})` }}
        />
      ))}
    </span>
  );
}
