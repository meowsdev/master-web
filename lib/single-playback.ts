import { RefObject, useCallback, useEffect, useRef } from 'react';

/*
 * One sound at a time, everywhere in the app (owner, 2026-12-29).
 *
 * A voice message in a chat, another voice message in a different chat, the welcome banner's video and a showcase
 * video could all play together, so nobody could tell which voice they were hearing. Every player in the app now
 * registers through here: starting one stops the one before it, whatever kind it is.
 *
 * Calls are not part of this. A call is not something the visitor pressed play on, and it must never be stopped by
 * a video starting somewhere else (`components/call/CallScreen.tsx` is deliberately left out).
 */

/** What a player does when something else starts: pause the sound, mute it, or close the player. */
type StopPlaying = () => void;

let current: StopPlaying | null = null;

/** This player is starting. Whatever held the sound before is stopped first. */
export function claimPlayback(stop: StopPlaying): void {
  const previous = current;
  // The new owner is written down before the old one is stopped, so the old player's own "I paused" handler
  // (which calls releasePlayback) cannot clear the claim that has just been made.
  current = stop;
  if (previous && previous !== stop) previous();
}

/** This player stopped by itself (paused, ended, or left the screen): it no longer holds the sound. */
export function releasePlayback(stop: StopPlaying): void {
  if (current === stop) current = null;
}

/**
 * The handlers for a plain <video> or <audio> element: spread them on the element and it joins the rule above.
 * Keep any handler of your own by calling these from inside it.
 */
export function useExclusiveMedia(ref: RefObject<HTMLMediaElement | null>) {
  // One stop function per player, kept for the player's whole life, so claim and release always match.
  const stop = useCallback(() => ref.current?.pause(), [ref]);
  useEffect(() => () => releasePlayback(stop), [stop]);
  return {
    onPlay: () => claimPlayback(stop),
    onPause: () => releasePlayback(stop),
    onEnded: () => releasePlayback(stop),
  };
}

/**
 * A player that is not a media element (a YouTube iframe, the banner's sound): while `isPlaying` is true it holds
 * the sound, and `stop` is called when something else starts.
 */
export function useExclusivePlayback(isPlaying: boolean, stop: StopPlaying): void {
  const latest = useRef(stop);
  useEffect(() => {
    latest.current = stop;
  });
  const call = useCallback(() => latest.current(), []);
  useEffect(() => {
    if (!isPlaying) return;
    claimPlayback(call);
    return () => releasePlayback(call);
  }, [isPlaying, call]);
}
