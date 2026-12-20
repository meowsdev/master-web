'use client';

import Image from 'next/image';
import { ChevronRight } from 'lucide-react';
import { useLocalizedName } from '@/lib/i18n';
import { Service } from '@/types/service.types';
import { SidePanelShell } from '@/components/modals/SidePanelShell';
import { AuthPrimaryButton } from '@/components/modals/auth/AuthDrawerShell';
import { Skeleton } from '@/components/ui/Skeleton';

interface ServicePreviewPanelProps {
  service: Service | null;
  onClose: () => void;
  /** Guests: "Contact Now" (log in, then chat). Signed in: "Book Service". */
  primaryActionLabel: string;
  onPrimaryAction: (service: Service) => void;
}

/* Hero photo, or a soft green block with the category icon until the service has one. */
function ServiceHero({ service }: { service: Service }) {
  if (service.imageUrl) {
    return (
      <div className="relative aspect-[2/1] w-full overflow-hidden rounded-[12px] bg-surface">
        <Image src={service.imageUrl} alt={service.name} fill sizes="530px" unoptimized className="object-cover" />
      </div>
    );
  }
  return (
    <div className="flex aspect-[2/1] w-full items-center justify-center rounded-[12px] bg-white text-[72px]">
      {service.category?.iconUrl && !service.category.iconUrl.startsWith('http') ? service.category.iconUrl : <Skeleton className="size-full rounded-[12px]" />}
    </div>
  );
}

/*
 * THE "Service info" panel (Figma "AC Repair & Service"), used by everyone: guests see it
 * when they pick a service, signed-in users open it from the chat header. It only
 * presents the service record; chatting and booking stay behind login.
 */
export function ServicePreviewPanel({ service, onClose, primaryActionLabel, onPrimaryAction }: ServicePreviewPanelProps) {
  const l = useLocalizedName();
  if (!service) return null;
  const features = service.features ?? [];
  const displayName = l(service.name, service.nameBn);

  return (
    // The list beside the panel stays clickable (AGENTS.md §9): picking another service swaps the details.
    <SidePanelShell title={displayName} onClose={onClose} showStoreBadges>
      <div className="flex flex-col gap-[24px]">
        <ServiceHero service={service} />

        <h2 className="border-l-[4px] border-primary pl-[12px] text-[24px] font-semibold leading-tight tracking-[-0.48px] text-ink">
          {displayName}
        </h2>

        {service.description && (
          <p className="text-[16px] font-medium leading-relaxed text-ink">{service.description}</p>
        )}

        {features.length > 0 && (
          <ul className="grid grid-cols-1 gap-x-[24px] gap-y-[20px] sm:grid-cols-2">
            {/* Admins type features freely, so two can read the same; the position keeps each key unique. */}
            {features.map((feature, index) => (
              <li key={`${index}-${feature}`} className="flex items-center gap-[8px] text-[14px] font-medium text-ink">
                <ChevronRight className="size-[16px] shrink-0 text-ink" strokeWidth={1.5} />
                <span>{feature}</span>
              </li>
            ))}
          </ul>
        )}

        <div className="flex justify-center pt-[8px]">
          <AuthPrimaryButton type="button" onClick={() => onPrimaryAction(service)}>
            {primaryActionLabel}
          </AuthPrimaryButton>
        </div>
      </div>
    </SidePanelShell>
  );
}
