import { API_BASE_URL } from './api-config';

/*
 * Voice messages: the upload returns a path on the backend ("/uploads/voice-messages/<uuid>.webm"); the message
 * carries it with the length in seconds after it ("?d=12"), because a browser cannot always read a recording's
 * length (Chrome's webm says "Infinity").
 */

/** Longest voice message, in seconds: recording stops by itself here. */
export const VOICE_MAX_SECONDS = 180;

export const voiceFileUrl = (path: string, seconds: number) => `${path}?d=${Math.max(1, Math.round(seconds))}`;

/** A file we uploaded ("/uploads/..."), at the backend's own address. */
export const uploadedFileSrc = (path: string) => (/^https?:\/\//.test(path) ? path : `${new URL(API_BASE_URL).origin}${path}`);

/** Where to play it from (the backend's own address) and how long it is (0 when unknown). */
export function readVoiceUrl(fileUrl: string): { src: string; seconds: number } {
  const [path, query = ''] = fileUrl.split('?');
  const seconds = Number(new URLSearchParams(query).get('d')) || 0;
  const src = /^https?:\/\//.test(path) ? path : `${new URL(API_BASE_URL).origin}${path}`;
  return { src, seconds };
}

/** 0:07, 1:25 */
export const formatVoiceTime = (seconds: number) => {
  const whole = Math.max(0, Math.floor(seconds));
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`;
};

/** What this browser records in: webm (Chrome, Firefox, Android), else mp4 (Safari, iPhone). */
export function pickVoiceFormat(): { mimeType: string; extension: string } | null {
  if (typeof MediaRecorder === 'undefined') return null;
  const formats = [
    { mimeType: 'audio/webm;codecs=opus', extension: '.webm' },
    { mimeType: 'audio/webm', extension: '.webm' },
    { mimeType: 'audio/mp4', extension: '.m4a' },
    { mimeType: 'audio/ogg;codecs=opus', extension: '.ogg' },
  ];
  return formats.find((format) => MediaRecorder.isTypeSupported(format.mimeType)) ?? null;
}
