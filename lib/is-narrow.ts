/**
 * True on a phone-sized screen (below Tailwind's `md`, 768px), where the app shows one area at a time (list, chat or
 * a full-screen panel). Used to skip things that would open on top of what the person just chose.
 */
export const isPhoneScreen = () => typeof window !== 'undefined' && window.matchMedia('(max-width: 767px)').matches;
