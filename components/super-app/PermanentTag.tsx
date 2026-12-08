import { HugeiconsIcon } from '@hugeicons/react';
import { Briefcase01Icon } from '@hugeicons/core-free-icons';

/*
 * "Permanent": a company-employee provider (owner, 2026-12-09; docs/permanent-providers.md). Shown to staff (admin,
 * counselor...) and to the provider themselves; never to a customer, who sees every provider the same way.
 */
export function PermanentTag({ small = false }: { small?: boolean }) {
  // Only the icon (owner, 2026-12-09): the briefcase alone says "company employee"; the tooltip names it.
  return (
    <span
      title="পার্মানেন্ট প্রোভাইডার (কোম্পানির কর্মী)"
      aria-label="Permanent provider"
      role="img"
      className={`inline-flex shrink-0 items-center justify-center rounded-full bg-secondary text-ink ${small ? 'size-[20px]' : 'size-[22px]'}`}
    >
      <HugeiconsIcon icon={Briefcase01Icon} size={small ? 12 : 13} />
    </span>
  );
}
