import { HugeiconsIcon } from '@hugeicons/react';
import { HammerIcon, LaptopIcon } from '@hugeicons/core-free-icons';
import { ServiceKind } from '@/types/catalog.types';
import { useT } from '@/lib/i18n';

/** The two kinds in the words staff use (docs/digital-service.md). */
export const KIND_LABEL: Record<ServiceKind, string> = { HOME: 'Home & Field', DIGITAL: 'Digital' };

/*
 * Which kind of work this person does, as one small mark beside their name, right of the verification tick
 * (owner, 2026-12-29): a laptop for Digital, a hammer for Home & Field. Staff could not tell the two apart
 * anywhere but inside the catalog, and a word beside every name would be a second thing to read.
 *
 * It is quiet grey, like the other marks beside a name: it says what someone *is*, and the brand colour is for
 * things to press. Nothing is drawn for a person whose kind is not known (an older backend, or a specialist who
 * has ticked no work yet), rather than guessing Home & Field.
 */
export function MemberKindMark({ kind, size = 15 }: { kind?: ServiceKind | null; size?: number }) {
  const t = useT();
  if (!kind) return null;
  const label = t(KIND_LABEL[kind]);
  return (
    <span title={label} aria-label={label} role="img" className="flex shrink-0 items-center text-muted">
      <HugeiconsIcon icon={kind === 'DIGITAL' ? LaptopIcon : HammerIcon} size={size} strokeWidth={1.8} />
    </span>
  );
}

/** A specialist does whatever they have ticked, so they can carry both marks (or none). */
export function MemberKindMarks({ kinds, size = 15 }: { kinds?: ServiceKind[]; size?: number }) {
  if (!kinds || kinds.length === 0) return null;
  return (
    <>
      {kinds.map((kind) => (
        <MemberKindMark key={kind} kind={kind} size={size} />
      ))}
    </>
  );
}
