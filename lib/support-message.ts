import { SupportMessageType } from '@/types/support-chat.types';

/** A list row's last-message line: the words, or what kind of file was sent (same labels as the backend's alerts). */
export function supportMessagePreview(message: { text: string; type?: SupportMessageType } | null | undefined): string | null {
  if (!message) return null;
  if (message.type === 'AUDIO') return '🎤 ভয়েস মেসেজ';
  if (message.type === 'IMAGE') return message.text ? `📷 ${message.text}` : '📷 ছবি';
  if (message.type === 'FILE') return `📄 ${message.text || 'ডকুমেন্ট'}`;
  return message.text;
}
