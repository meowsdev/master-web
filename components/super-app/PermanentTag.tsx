import { HugeiconsIcon } from '@hugeicons/react';
import { Briefcase01Icon } from '@hugeicons/core-free-icons';
import { useT } from '@/lib/i18n';

/*
 * "Permanent": a company-employee partner (owner, 2026-12-09; docs/permanent-partners.md). Shown to staff (admin,
 * counselor...) and to the partner themselves; never to a client, who sees every partner the same way.
 */
export function PermanentTag({ small = false }: { small?: boolean }) {
  const t = useT();
  // Only the icon (owner, 2026-12-09): the briefcase alone says "company employee"; the tooltip names it.
  return (
    <span
      title={t('Permanent partner (company employee)')}
      aria-label={t('Permanent partner')}
      role="img"
      className={`inline-flex shrink-0 items-center justify-center rounded-full bg-secondary text-ink ${small ? 'size-[20px]' : 'size-[22px]'}`}
    >
      <HugeiconsIcon icon={Briefcase01Icon} size={small ? 12 : 13} />
    </span>
  );
}
