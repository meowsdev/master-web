'use client';

import { useState } from 'react';
import { translate, useT } from '@/lib/i18n';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { SidePanelShell } from '@/components/modals/SidePanelShell';
import { LoadingState } from '@/components/ui/BrandLoader';
import { ORDER_CONFIRM_NOTICE_KEY, OrderConfirmSettings, orderConfirmFlowService } from '@/services/order-confirm-flow.service';
import { PointListEditor } from './PointListEditor';

/*
 * Settings > "After an order is confirmed" (owner, 2026-12-17). Two panels the client sees about a placed order:
 * the notice they agree to right after confirming it, and the offer to pay now that greets them while the order
 * runs. Switched off, a client sees neither.
 *
 * Only the lists are an admin's to write (owner, 2026-12-18): the points of the notice and what the client gets for
 * paying early, and the notice has a list per kind of service (owner, 2026-12-29): Home & Field and Digital are
 * written separately and each is shown on its own orders. Headings, first lines, button labels and the amount asked for are fixed in the code, the same on
 * every order, so there is nothing here to retype and nothing to get wrong.
 */
export function OrderConfirmNoticePanel({ onClose }: { onClose: () => void }) {
  const t = useT();
  const queryClient = useQueryClient();
  const { data, isLoading, isError } = useQuery({ queryKey: ['order-confirm-settings'], queryFn: orderConfirmFlowService.settings });

  return (
    <SidePanelShell title={t('After an order is confirmed')} onClose={onClose}>
      <div className="pb-[24px]">
        {isLoading && <LoadingState />}
        {isError && <p className="text-[14px] font-medium text-[#d64545]">{t('These settings could not be fetched.')}</p>}
        {data && <Editor key={JSON.stringify(data)} saved={data} onSaved={() => {
          void queryClient.invalidateQueries({ queryKey: ['order-confirm-settings'] });
          void queryClient.invalidateQueries({ queryKey: ORDER_CONFIRM_NOTICE_KEY });
        }} />}
      </div>
    </SidePanelShell>
  );
}

function Editor({ saved, onSaved }: { saved: OrderConfirmSettings; onSaved: () => void }) {
  const t = useT();
  const [form, setForm] = useState(saved);
  const set = <K extends keyof OrderConfirmSettings['notice']>(key: K, value: OrderConfirmSettings['notice'][K]) =>
    setForm((current) => ({ ...current, notice: { ...current.notice, [key]: value } }));

  const save = useMutation({
    mutationFn: () => orderConfirmFlowService.saveSettings(form),
    onSuccess: () => {
      toast.success(translate('Saved'));
      onSaved();
    },
    onError: (error: unknown) => {
      const message = (error as { response?: { data?: { message?: string | string[] } } })?.response?.data?.message;
      toast.error((Array.isArray(message) ? message[0] : message) ?? translate('Could not save'));
    },
  });

  return (
    <div className="flex flex-col gap-[20px]">
      <Row title={t('Show these panels')} hint={t('Off: no notice, no pay offer')}>
        <button
          type="button"
          role="switch"
          aria-checked={form.notice.isOn}
          aria-label={t('Show these panels')}
          onClick={() => set('isOn', !form.notice.isOn)}
          className="relative h-[22px] w-[40px] shrink-0 cursor-pointer rounded-full"
        >
          <span className={`absolute inset-0 rounded-full ${form.notice.isOn ? 'bg-primary' : 'bg-muted/40'}`} />
          <span className={`absolute top-[3px] size-[16px] rounded-full bg-white shadow transition-all ${form.notice.isOn ? 'left-[21px]' : 'left-[3px]'}`} />
        </button>
      </Row>

      <Section title={t('1 · The notice')} hint={t('Opens on confirm. The order stands either way.')}>
        <Field label={t('Home & Field orders')}>
          <PointListEditor points={form.notice.points} onChange={(points) => set('points', points)} addLabel={t('Add a point')} />
        </Field>
        <Field label={t('Digital orders')}>
          <PointListEditor points={form.notice.digitalPoints} onChange={(points) => set('digitalPoints', points)} addLabel={t('Add a point')} />
        </Field>
      </Section>

      <Section title={t('2 · Pay now, while the order runs')} hint={t('Shown once each visit while the order runs and money is owed.')}>
        <Field label={t('What they get for paying early')}>
          <PointListEditor points={form.notice.benefits} onChange={(benefits) => set('benefits', benefits)} addLabel={t('Add a benefit')} />
        </Field>
      </Section>

      {/* What the client is asked for is the bill itself; only a job with no price yet has a figure of its own. */}
      <p className="text-[12px] font-medium leading-relaxed text-muted">
        The client is asked for the order&apos;s own price, and may change it. A custom job with no price yet is asked for ৳300. An order
        nobody has been found for yet is never asked for money.
      </p>

      <button
        type="button"
        disabled={save.isPending}
        onClick={() => save.mutate()}
        className="h-[40px] cursor-pointer rounded-[10px] bg-primary px-[20px] text-[14px] font-semibold text-white disabled:cursor-not-allowed disabled:bg-primary-disabled"
      >
        {save.isPending ? t('Saving...') : t('Save')}
      </button>
    </div>
  );
}

function Section({ title, hint, children }: { title: string; hint: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-[10px] border-t border-line pt-[16px]">
      <div>
        <h4 className="text-[13px] font-semibold uppercase tracking-[0.4px] text-muted">{title}</h4>
        <p className="mt-[2px] text-[12px] font-medium leading-relaxed text-muted">{hint}</p>
      </div>
      {children}
    </section>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="flex w-full min-w-0 flex-col gap-[6px]">
      <span className="text-[13px] font-semibold text-ink">{label}</span>
      {children}
    </label>
  );
}

function Row({ title, hint, children }: { title: string; hint: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-[12px]">
      <span className="flex flex-col">
        <span className="text-[14px] font-semibold text-ink">{title}</span>
        <span className="text-[12px] font-medium leading-relaxed text-muted">{hint}</span>
      </span>
      {children}
    </div>
  );
}
