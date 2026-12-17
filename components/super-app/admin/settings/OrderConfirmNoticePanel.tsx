'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { SidePanelShell } from '@/components/modals/SidePanelShell';
import { LoadingState } from '@/components/ui/BrandLoader';
import { ORDER_CONFIRM_NOTICE_KEY, OrderConfirmSettings, orderConfirmFlowService } from '@/services/order-confirm-flow.service';
import { PointListEditor } from './PointListEditor';

const inputClass = 'h-[40px] w-full rounded-[8px] border border-line bg-white px-[10px] text-[14px] font-medium text-ink outline-none focus:border-primary';
const areaClass = 'w-full rounded-[8px] border border-line bg-white p-[10px] text-[14px] font-medium leading-relaxed text-ink outline-none focus:border-primary';

/*
 * Settings > "After an order is confirmed" (owner, 2026-12-17). An admin writes every word the client sees about
 * a placed order: the notice they agree to right after confirming it (the price and the amount of work may change
 * after the visit), and the offer to pay now that greets them while the order is running. Switched off, a client
 * sees neither.
 *
 * The two amounts below belong to an order whose price is not set yet (a custom job the partner prices after the
 * visit): what is asked for, and the most a client may pay while there is still no bill to measure it against.
 */
export function OrderConfirmNoticePanel({ onClose }: { onClose: () => void }) {
  const queryClient = useQueryClient();
  const { data, isLoading, isError } = useQuery({ queryKey: ['order-confirm-settings'], queryFn: orderConfirmFlowService.settings });

  return (
    <SidePanelShell title="After an order is confirmed" onClose={onClose}>
      <div className="pb-[24px]">
        {isLoading && <LoadingState />}
        {isError && <p className="text-[14px] font-medium text-[#d64545]">These settings could not be fetched.</p>}
        {data && <Editor key={JSON.stringify(data)} saved={data} onSaved={() => {
          void queryClient.invalidateQueries({ queryKey: ['order-confirm-settings'] });
          void queryClient.invalidateQueries({ queryKey: ORDER_CONFIRM_NOTICE_KEY });
        }} />}
      </div>
    </SidePanelShell>
  );
}

function Editor({ saved, onSaved }: { saved: OrderConfirmSettings; onSaved: () => void }) {
  const [form, setForm] = useState(saved);
  const set = <K extends keyof OrderConfirmSettings['notice']>(key: K, value: OrderConfirmSettings['notice'][K]) =>
    setForm((current) => ({ ...current, notice: { ...current.notice, [key]: value } }));

  const save = useMutation({
    mutationFn: () => orderConfirmFlowService.saveSettings(form),
    onSuccess: () => {
      toast.success('Saved');
      onSaved();
    },
    onError: (error: unknown) => {
      const message = (error as { response?: { data?: { message?: string | string[] } } })?.response?.data?.message;
      toast.error((Array.isArray(message) ? message[0] : message) ?? 'Could not save');
    },
  });

  const isAmountOrderWrong = form.pricePendingAdvance > form.pricePendingAdvanceMax;

  return (
    <div className="flex flex-col gap-[20px]">
      <Row title="Show these panels" hint="Off: a client sees neither the notice after confirming nor the offer to pay on a running order.">
        <button
          type="button"
          role="switch"
          aria-checked={form.notice.isOn}
          aria-label="Show these panels"
          onClick={() => set('isOn', !form.notice.isOn)}
          className="relative h-[22px] w-[40px] shrink-0 cursor-pointer rounded-full"
        >
          <span className={`absolute inset-0 rounded-full ${form.notice.isOn ? 'bg-primary' : 'bg-muted/40'}`} />
          <span className={`absolute top-[3px] size-[16px] rounded-full bg-white shadow transition-all ${form.notice.isOn ? 'left-[21px]' : 'left-[3px]'}`} />
        </button>
      </Row>

      <Section title="1 · The notice" hint="Opens the moment the order is confirmed. The order stands whether they agree or not; they go on by agreeing.">
        <Field label="Heading">
          <input value={form.notice.noticeTitle} onChange={(event) => set('noticeTitle', event.target.value)} className={inputClass} aria-label="Notice heading" />
        </Field>
        <Field label="First words">
          <textarea value={form.notice.noticeLead} onChange={(event) => set('noticeLead', event.target.value)} rows={2} className={areaClass} aria-label="Notice text" />
        </Field>
        <Field label="The points they agree to">
          <PointListEditor points={form.notice.points} onChange={(points) => set('points', points)} addLabel="Add a point" />
        </Field>
        <Field label="Agree button">
          <input value={form.notice.agreeLabel} onChange={(event) => set('agreeLabel', event.target.value)} className={inputClass} aria-label="Agree button" />
        </Field>
      </Section>

      <Section title="2 · Pay now, while the order runs" hint="Shown once each time the client opens the site or the app, from the moment a partner accepts the order until nothing is owed or the work is done. Closing or skipping it ends it until they come back.">
        <Field label="Heading">
          <input value={form.notice.advanceTitle} onChange={(event) => set('advanceTitle', event.target.value)} className={inputClass} aria-label="Advance panel heading" />
        </Field>
        <Field label="First words">
          <textarea value={form.notice.advanceLead} onChange={(event) => set('advanceLead', event.target.value)} rows={3} className={areaClass} aria-label="Advance panel text" />
        </Field>
        <Field label="What they get for paying early">
          <PointListEditor points={form.notice.benefits} onChange={(benefits) => set('benefits', benefits)} addLabel="Add a benefit" />
        </Field>
        <div className="flex gap-[10px]">
          <Field label="Pay button">
            <input value={form.notice.payLabel} onChange={(event) => set('payLabel', event.target.value)} className={inputClass} aria-label="Pay button" />
          </Field>
          <Field label="Skip button">
            <input value={form.notice.skipLabel} onChange={(event) => set('skipLabel', event.target.value)} className={inputClass} aria-label="Skip button" />
          </Field>
        </div>
      </Section>

      <Section title="An order with no price yet" hint="A custom job our partner prices after seeing the work. There is no bill, so these two amounts take its place.">
        <div className="flex gap-[10px]">
          <Field label="Advance asked for (৳)">
            <input
              type="number"
              min={0}
              value={form.pricePendingAdvance}
              onChange={(event) => setForm((current) => ({ ...current, pricePendingAdvance: Number(event.target.value) || 0 }))}
              className={inputClass}
              aria-label="Advance asked for"
            />
          </Field>
          <Field label="Most they may pay (৳)">
            <input
              type="number"
              min={0}
              value={form.pricePendingAdvanceMax}
              onChange={(event) => setForm((current) => ({ ...current, pricePendingAdvanceMax: Number(event.target.value) || 0 }))}
              className={inputClass}
              aria-label="Most they may pay"
            />
          </Field>
        </div>
        {isAmountOrderWrong && <p className="text-[12px] font-medium text-[#d64545]">The advance asked for cannot be more than the most they may pay.</p>}
      </Section>

      <p className="text-[12px] font-medium leading-relaxed text-muted">
        An order nobody has been found for yet (Unassigned, or placed where no partner works) is never asked for money, whatever is written here.
      </p>

      <button
        type="button"
        disabled={save.isPending || isAmountOrderWrong}
        onClick={() => save.mutate()}
        className="h-[40px] cursor-pointer rounded-[10px] bg-primary text-[14px] font-semibold text-white hover:bg-primary/90 disabled:cursor-not-allowed disabled:bg-primary-disabled"
      >
        {save.isPending ? 'Saving...' : 'Save'}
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
