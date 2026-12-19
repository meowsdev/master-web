'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { translate, useT } from '@/lib/i18n';
import { toast } from 'sonner';
import { LoadingState } from '@/components/ui/BrandLoader';
import { BroadcastChannel, broadcastService } from '@/services/broadcast.service';
import { ROLE_WORD, STATUS, apiError, bodyClass, dateTime } from './broadcast-options';

/** What became of the SMS half. NO_GATEWAY is only on rows from before the gateway was wired in (2026-12-19). */
const SMS_STATUS_LABEL: Record<string, string> = {
  SENT: 'SMS sent',
  PARTIAL: 'SMS: some failed',
  FAILED: 'SMS failed',
  LOW_BALANCE: 'SMS skipped: balance too low',
  NO_GATEWAY: 'SMS: no gateway set up',
};

/** What has been sent before, newest first: the counts, and the way to call back a scheduled one. */
export function BroadcastHistory({ adminId, channel }: { adminId: string; channel: BroadcastChannel }) {
  const t = useT();
  const queryClient = useQueryClient();
  const queryKey = ['broadcasts', adminId];
  // While one is sending or waiting, keep the counts fresh.
  const { data: all = [], isLoading } = useQuery({
    queryKey,
    queryFn: broadcastService.list,
    refetchInterval: (query) => (query.state.data?.some((row) => row.status === 'SENDING' || row.status === 'SCHEDULED') ? 10_000 : false),
  });
  const cancel = useMutation({
    mutationFn: broadcastService.cancel,
    onSuccess: () => {
      toast.success(translate('It was cancelled.'));
      void queryClient.invalidateQueries({ queryKey });
    },
    onError: (error) => toast.error(apiError(error, translate('It could not be cancelled.'))),
  });

  // Each tab shows its own: notifications sent, or Support-chat messages sent. Older rows are messages.
  const data = all.filter((row) => (row.channel ?? 'MESSAGE') === channel);

  if (isLoading) return <LoadingState />;
  if (data.length === 0) return <p className={bodyClass}>{channel === 'NOTIFICATION' ? 'No notification has been sent yet.' : 'No message has been sent yet.'}</p>;
  return (
    <ul className="overflow-hidden rounded-[16px] border border-line bg-line [&>li]:bg-white [&>li+li]:mt-px">
      {data.map((row) => {
        const status = STATUS[row.status];
        return (
          <li key={row.id} className="p-[14px]">
            <div className="flex items-center justify-between gap-[8px]">
              <span className={bodyClass}>
                {row.status === 'SENT' && row.sentAt ? dateTime(row.sentAt) : dateTime(row.scheduledAt)} · {t(ROLE_WORD[row.audienceRole])}
                {row.pickMode === 'TOP' && row.topN ? ` · ${t('top')} ${row.topN}` : ''}
                {row.pickMode === 'SELECTED' ? ` · ${t('a chosen list')}` : ''}
              </span>
              <span className={`shrink-0 text-[13px] font-semibold ${status.className}`}>{status.text}</span>
            </div>
            {row.title && <p className="mt-[6px] text-[15px] font-semibold leading-snug tracking-[-0.2px] text-ink">{row.title}</p>}
            <p className={`mt-[4px] line-clamp-3 whitespace-pre-wrap ${row.title ? bodyClass : 'text-[15px] font-semibold leading-snug tracking-[-0.2px] text-ink'}`}>{row.message}</p>
            <p className={`mt-[8px] ${bodyClass}`}>
              {row.recipientCount} {t('people')}
              {row.viaApp && ` · ${row.channel === 'NOTIFICATION' ? t('notification') : t('in the app')}, ${row.appSent} ${t('received it')}`}
              {row.viaSms && ` · ${t(SMS_STATUS_LABEL[row.smsStatus] ?? 'SMS')}`}
            </p>
            {row.status === 'FAILED' && row.error && <p className="mt-[4px] text-[13px] font-normal text-[#d64545]">{row.error}</p>}
            {row.status === 'SCHEDULED' && (
              <button
                type="button"
                disabled={cancel.isPending}
                onClick={() => cancel.mutate(row.id)}
                className="mt-[10px] h-[40px] w-full max-w-[400px] cursor-pointer rounded-[10px] border border-chip bg-white text-[14px] font-semibold text-ink disabled:opacity-50"
              >
                {t('Cancel it')}
              </button>
            )}
          </li>
        );
      })}
    </ul>
  );
}
