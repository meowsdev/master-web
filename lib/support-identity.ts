import { CompanyProfile } from '@/services/company-profile.service';
import { showcaseOf } from '@/lib/company-showcase';

/*
 * What the Support chat calls itself to a client, partner or specialist (owner, 2026-12-12): the picture, the
<<<<<<< Updated upstream
 * head and the sub-head an admin sets in Settings > সাপোর্ট. A field left empty there falls back to the company
=======
 * head and the sub-head an admin sets in Settings > Support. A field left empty there falls back to the company
>>>>>>> Stashed changes
 * profile's logo, name and tagline, which is what the chat showed before this existed — so nothing changes until
 * an admin fills it in. Every place a member sees Support (the chat header, the chat list row) reads it from here.
 */
export function supportIdentity(company: CompanyProfile | null | undefined) {
  const support = showcaseOf(company?.showcase).support;
  return {
    name: support.name || company?.name || '',
    tagline: support.tagline || company?.tagline || '',
    logoUrl: support.logoUrl || company?.logoUrl || null,
  };
}
