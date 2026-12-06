import { SupportMessageType } from '@/types/support-chat.types';
import { formatCallDuration, parseCallLog } from '@/lib/call/call-log';

/** A list row's last-message line: the words, or what kind of file was sent (same labels as the backend's alerts). */
export function supportMessagePreview(message: { text: string; type?: SupportMessageType } | null | undefined): string | null {
  if (!message) return null;
  if (message.type === 'AUDIO') return '🎤 ভয়েস মেসেজ';
  if (message.type === 'CALL') {
    // A list row cannot tell sides here: answered shows its length, otherwise it was missed.
    const log = parseCallLog(message.text);
    if (!log) return '📞 কল';
    return log.outcome === 'COMPLETED' ? `📞 ${log.media === 'VIDEO' ? 'ভিডিও' : 'ভয়েস'} কল · ${formatCallDuration(log.durationSec)}` : `📞 মিসড ${log.media === 'VIDEO' ? 'ভিডিও' : 'ভয়েস'} কল`;
  }
  if (message.type === 'IMAGE') return message.text ? `📷 ${message.text}` : '📷 ছবি';
  if (message.type === 'FILE') return `📄 ${message.text || 'ডকুমেন্ট'}`;
  return message.text;
}
