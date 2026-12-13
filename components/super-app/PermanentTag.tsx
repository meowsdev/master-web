import { HugeiconsIcon } from '@hugeicons/react';
import { Briefcase01Icon } from '@hugeicons/core-free-icons';

/*
 * "Permanent": a company-employee partner (owner, 2026-12-09; docs/permanent-partners.md). Shown to staff (admin,
 * counselor...) and to the partner themselves; never to a client, who sees every partner the same way.
 */
export function PermanentTag({ small = false }: { small?: boolean }) {
  // Only the icon (owner, 2026-12-09): the briefcase alone says "company employee"; the tooltip names it.
  return (
    <span
<<<<<<< Updated upstream
      title="পার্মানেন্ট পার্টনার (কোম্পানির কর্মী)"
=======
      title="Permanent partner (company employee)"
>>>>>>> Stashed changes
      aria-label="Permanent partner"
      role="img"
      className={`inline-flex shrink-0 items-center justify-center rounded-full bg-secondary text-ink ${small ? 'size-[20px]' : 'size-[22px]'}`}
    >
      <HugeiconsIcon icon={Briefcase01Icon} size={small ? 12 : 13} />
    </span>
  );
}
