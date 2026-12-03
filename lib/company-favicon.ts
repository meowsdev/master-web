import type { CompanyProfile } from '@/services/company-profile.service';

/**
 * The favicon URL for the company's logo, or null when no logo is set. `?v=updatedAt` changes whenever the profile is
 * saved, so browsers fetch the new logo instead of keeping the cached icon.
 */
export function companyFaviconHref(company: Pick<CompanyProfile, 'logoUrl' | 'updatedAt'> | null | undefined): string | null {
  const logoUrl = company?.logoUrl?.trim();
  if (!logoUrl) return null;
  if (!company?.updatedAt) return logoUrl;
  const version = encodeURIComponent(company.updatedAt);
  return `${logoUrl}${logoUrl.includes('?') ? '&' : '?'}v=${version}`;
}
