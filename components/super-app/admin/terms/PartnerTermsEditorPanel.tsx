'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { HugeiconsIcon } from '@hugeicons/react';
import { Delete02Icon, PlusSignIcon } from '@hugeicons/core-free-icons';
import { SidePanelShell } from '@/components/modals/SidePanelShell';
import { fieldControlClass } from '@/components/modals/place-order/OrderField';
import { PartnerTerms, partnerTermsService } from '@/services/partner-terms.service';
import { ChipRow } from '../../ChipRow';
import { TermsText } from '../../kyc/TermsText';

import { LoadingState } from '@/components/ui/BrandLoader';
/** A section while editing: its points as one line each. */
interface DraftSection {
  heading: string;
  pointsText: string;
}

type Mode = 'EDIT' | 'PREVIEW' | 'HISTORY';
const MODES = [
  { id: 'EDIT', label: 'Edit' },
  { id: 'PREVIEW', label: 'Preview' },
  { id: 'HISTORY', label: 'Earlier versions' },
] as const;

const toDraft = (terms: PartnerTerms | null): DraftSection[] => (terms?.sections ?? []).map((section) => ({ heading: section.heading, pointsText: section.points.join('\n') }));
const toSections = (draft: DraftSection[]) =>
  draft
    .map((section) => ({ heading: section.heading.trim(), points: section.pointsText.split('\n').map((line) => line.trim()).filter(Boolean) }))
    .filter((section) => section.heading && section.points.length > 0);
const formatDate = (iso: string | null | undefined) => (iso ? new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }) : 'the original text');

const apiError = (error: unknown, fallback: string) => {
  const message = (error as { response?: { data?: { message?: string | string[] } } })?.response?.data?.message;
  return (Array.isArray(message) ? message[0] : message) || fallback;
};

/*
 * Admin: the partner terms (conduct and liability). Edit a copy of the current text, see it as partners will, and
 * publish it as a new version. Versions are never changed or deleted, so what each partner accepted can always be
 * shown; publishing asks every verified partner to accept the new version on their next visit.
 */
export function PartnerTermsEditorPanel({ adminId, onClose }: { adminId: string; onClose: () => void }) {
  const queryKey = ['admin-partner-terms', adminId];
  const { data: versions, isLoading, isError } = useQuery({ queryKey, queryFn: partnerTermsService.versions });

  return (
    <SidePanelShell title="Partner terms" onClose={onClose}>
      {isLoading && <LoadingState />}
      {isError && <p className="text-[14px] font-medium text-[#d64545]">The terms could not be fetched.</p>}
      {/* Keyed by the newest version: after a publish the editor starts again from it. An empty list is the
          ordinary start, not an error: nothing is published until an admin writes it here (owner, 2026-12-17). */}
      {versions && <Editor key={versions[0]?.version ?? 0} adminId={adminId} versions={versions} />}
    </SidePanelShell>
  );
}

function Editor({ adminId, versions }: { adminId: string; versions: PartnerTerms[] }) {
  const queryClient = useQueryClient();
  const current = versions[0] ?? null;
  const [mode, setMode] = useState<Mode>('EDIT');
  const [title, setTitle] = useState(current?.title ?? '');
  const [sections, setSections] = useState<DraftSection[]>(() => toDraft(current));
  const [isConfirming, setIsConfirming] = useState(false);
  const cleaned = toSections(sections);
  const isChanged = title.trim() !== (current?.title ?? '') || JSON.stringify(cleaned) !== JSON.stringify(current?.sections ?? []);
  const canPublish = isChanged && title.trim().length > 0 && cleaned.length > 0;

  const publish = useMutation({
    mutationFn: () => partnerTermsService.publish({ title: title.trim(), sections: cleaned }),
    onSuccess: (published) => {
      toast.success(`Version ${published.version} was published. Approved partners will be asked to accept it next time.`);
      setIsConfirming(false);
      void queryClient.invalidateQueries({ queryKey: ['admin-partner-terms', adminId] });
      void queryClient.invalidateQueries({ queryKey: ['partner-terms-current'] });
    },
    onError: (error) => toast.error(apiError(error, 'It could not be published.')),
  });

  const setSection = (index: number, change: Partial<DraftSection>) => setSections((list) => list.map((section, i) => (i === index ? { ...section, ...change } : section)));

  return (
    <div className="pb-[24px]">
      <p className="rounded-[12px] bg-surface p-[12px] text-[12px] font-medium leading-relaxed text-muted">
        {current ? (
          <>
            <span className="font-semibold text-ink">Version {current.version}</span> is in force ({formatDate(current.publishedAt)}). Changing and publishing here makes a new version; the earlier ones are not deleted, so who agreed to which text can always be shown.
          </>
        ) : (
          <>
            <span className="font-semibold text-ink">No terms are published yet.</span> Partners cannot send a verification until these are written and published here. Later changes make new versions; the earlier ones are never deleted, so who agreed to which text can always be shown.
          </>
        )}
      </p>
      <ChipRow chips={MODES} activeId={mode} onSelect={setMode} label="Terms editor" rowClassName="px-0 py-[12px]" />

      {mode === 'EDIT' && (
        <>
          <div className="rounded-[10px] border border-line bg-white px-[12px] py-[8px]">
            <input value={title} onChange={(event) => setTitle(event.target.value)} maxLength={200} placeholder="Title" className={`${fieldControlClass} font-semibold`} />
          </div>
          {sections.map((section, index) => (
            <div key={index} className="mt-[12px] rounded-[12px] border border-line bg-white p-[12px]">
              <div className="flex items-center gap-[8px]">
                <input value={section.heading} onChange={(event) => setSection(index, { heading: event.target.value })} maxLength={200} placeholder="Section heading" className={`${fieldControlClass} font-semibold`} />
                <button type="button" onClick={() => setSections((list) => list.filter((_, i) => i !== index))} aria-label="Delete the section" className="shrink-0 cursor-pointer text-muted hover:text-[#d64545]">
                  <HugeiconsIcon icon={Delete02Icon} size={18} />
                </button>
              </div>
              <textarea
                value={section.pointsText}
                onChange={(event) => setSection(index, { pointsText: event.target.value })}
                rows={Math.min(10, Math.max(3, section.pointsText.split('\n').length + 1))}
                placeholder="One point per line"
                className={`${fieldControlClass} mt-[8px] w-full resize-y rounded-[8px] border border-line px-[10px] py-[8px] text-[13px] leading-relaxed`}
              />
            </div>
          ))}
          <button type="button" onClick={() => setSections((list) => [...list, { heading: '', pointsText: '' }])} className="mt-[12px] flex cursor-pointer items-center gap-[6px] text-[14px] font-semibold text-primary">
            <HugeiconsIcon icon={PlusSignIcon} size={16} strokeWidth={2.5} />
            Add a new section
          </button>
          <p className="mt-[8px] text-[12px] font-medium text-muted">Write each point on its own line. Empty sections and empty lines are dropped.</p>
        </>
      )}

      {mode === 'PREVIEW' && <TermsText terms={{ title: title.trim() || '(no title)', sections: cleaned }} />}

      {mode === 'HISTORY' && (
        <ul className="flex flex-col gap-[12px]">
          {versions.map((version) => (
            <li key={version.version}>
              <details className="rounded-[12px] border border-line bg-white p-[12px]">
                <summary className="cursor-pointer text-[14px] font-semibold text-ink">
                  Version {version.version} · {formatDate(version.publishedAt)} {version.version === current.version && <span className="text-primary">(in force)</span>}
                </summary>
                <div className="mt-[10px]">
                  <TermsText terms={version} />
                </div>
              </details>
            </li>
          ))}
        </ul>
      )}

      {mode !== 'HISTORY' && (
        <div className="mt-[20px] rounded-[12px] border border-line bg-surface p-[12px]">
          {isConfirming ? (
            <>
              <p className="text-[13px] font-semibold text-ink">Publish it?</p>
              <p className="mt-[4px] text-[12px] font-medium leading-relaxed text-muted">
                This becomes version {(current?.version ?? 0) + 1}. Every approved partner is asked to read and accept the new terms the next time they open the app; new applicants see these when they submit their KYC.
              </p>
              <div className="mt-[10px] flex gap-[8px]">
                <button type="button" disabled={publish.isPending} onClick={() => setIsConfirming(false)} className="h-[40px] flex-1 cursor-pointer rounded-[10px] border border-chip bg-white text-[14px] font-semibold text-ink hover:bg-surface disabled:opacity-50">
                  Not now
                </button>
                <button type="button" disabled={publish.isPending} onClick={() => publish.mutate()} className="h-[40px] flex-1 cursor-pointer rounded-[10px] bg-primary text-[14px] font-semibold text-white hover:bg-primary/90 disabled:bg-primary-disabled">
                  {publish.isPending ? 'Publishing...' : 'Yes, publish it'}
                </button>
              </div>
            </>
          ) : (
            <button
              type="button"
              disabled={!canPublish}
              onClick={() => setIsConfirming(true)}
              className="h-[40px] w-full cursor-pointer rounded-[10px] bg-primary text-[14px] font-semibold text-white hover:bg-primary/90 disabled:cursor-not-allowed disabled:bg-primary-disabled"
            >
              Publish as a new version
            </button>
          )}
          {!isChanged && !isConfirming && <p className="mt-[6px] text-center text-[12px] font-medium text-muted">It can only be published once something changes.</p>}
        </div>
      )}
    </div>
  );
}
