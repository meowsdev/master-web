import { SupportMessageType } from '@/types/support-chat.types';
import { formatCallDuration, parseCallLog } from '@/lib/call/call-log';

/** A list row's last-message line: the words, or what kind of file was sent (same labels as the backend's alerts). */
export function supportMessagePreview(message: { text: string; type?: SupportMessageType } | null | undefined): string | null {
  if (!message) return null;
  if (message.type === 'AUDIO') return '🎤 Voice message';
  if (message.type === 'CALL') {
    // A list row cannot tell sides here: answered shows its length, otherwise it was missed.
    const log = parseCallLog(message.text);
    if (!log) return '📞 Call';
    return log.outcome === 'COMPLETED' ? `📞 ${log.media === 'VIDEO' ? 'Video' : 'Voice'} call · ${formatCallDuration(log.durationSec)}` : `📞 Missed ${log.media === 'VIDEO' ? 'video' : 'voice'} call`;
  }
  if (message.type === 'IMAGE') return message.text ? `📷 ${message.text}` : '📷 Photo';
  if (message.type === 'FILE') return `📄 ${message.text || 'Document'}`;
  return message.text;
}
