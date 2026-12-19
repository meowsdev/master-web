'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { translate } from '@/lib/i18n';
import { toast } from 'sonner';
import { pickVoiceFormat, VOICE_MAX_SECONDS } from '@/lib/voice-message';

export interface RecordedVoice {
  audio: Blob;
  extension: string;
  seconds: number;
}

/*
 * Records one voice message from the microphone, like WhatsApp: start, a running timer, then cancel (thrown away) or
 * finish (handed back). Stops by itself at VOICE_MAX_SECONDS. The microphone is released as soon as it stops, and
 * when the chat closes mid-recording.
 */
export function useVoiceRecorder(onFinished: (voice: RecordedVoice) => void) {
  const [isRecording, setIsRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);
  // The live microphone stream while recording, for the sound bars in the chat box (VoiceWaveform).
  const [stream, setStream] = useState<MediaStream | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const startedAtRef = useRef(0);
  const keepRef = useRef(false);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const onFinishedRef = useRef(onFinished);
  useEffect(() => {
    onFinishedRef.current = onFinished;
  }, [onFinished]);

  const release = useCallback(() => {
    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = null;
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    recorderRef.current = null;
    setStream(null);
    setIsRecording(false);
    setSeconds(0);
  }, []);

  const stop = useCallback((keep: boolean) => {
    const recorder = recorderRef.current;
    if (!recorder) return;
    keepRef.current = keep;
    if (recorder.state !== 'inactive') recorder.stop();
    else release();
  }, [release]);

  const start = useCallback(async () => {
    if (recorderRef.current) return;
    const format = pickVoiceFormat();
    if (!format || !navigator.mediaDevices?.getUserMedia) {
      toast.error(translate('This browser cannot record voice.'));
      return;
    }
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch {
      toast.error(translate('Allow microphone access, then try again.'));
      return;
    }
    const recorder = new MediaRecorder(stream, { mimeType: format.mimeType });
    streamRef.current = stream;
    recorderRef.current = recorder;
    chunksRef.current = [];
    keepRef.current = false;
    recorder.ondataavailable = (event) => {
      if (event.data.size > 0) chunksRef.current.push(event.data);
    };
    recorder.onstop = () => {
      const length = (Date.now() - startedAtRef.current) / 1000;
      const audio = new Blob(chunksRef.current, { type: format.mimeType.split(';')[0] });
      const keep = keepRef.current;
      release();
      // Under a second is a slip of the finger, as in WhatsApp.
      if (!keep) return;
      if (length < 1 || audio.size === 0) {
        toast.info(translate('The voice message is too short, record it again.'));
        return;
      }
      onFinishedRef.current({ audio, extension: format.extension, seconds: Math.min(length, VOICE_MAX_SECONDS) });
    };
    recorder.start(250);
    startedAtRef.current = Date.now();
    setSeconds(0);
    setStream(stream);
    setIsRecording(true);
    timerRef.current = setInterval(() => {
      const elapsed = (Date.now() - startedAtRef.current) / 1000;
      setSeconds(elapsed);
      if (elapsed >= VOICE_MAX_SECONDS) stop(true);
    }, 250);
  }, [release, stop]);

  // Leaving the chat mid-recording throws it away and frees the microphone.
  useEffect(() => () => {
    keepRef.current = false;
    if (recorderRef.current && recorderRef.current.state !== 'inactive') recorderRef.current.stop();
    if (timerRef.current) clearInterval(timerRef.current);
    streamRef.current?.getTracks().forEach((track) => track.stop());
  }, []);

  return { isRecording, seconds, stream, start, cancel: () => stop(false), finish: () => stop(true) };
}
