import type { CompanyProfile } from '@/services/company-profile.service';

/**
 * The favicon URL for the company's logo, or null when no logo is set. It is the site's own `/company-icon` (see
 * app/company-icon/route.ts), never the backend's address: Chrome, Edge and Safari do not reliably show an icon from
 * another origin (or an http one on an https page). `?v=updatedAt` changes whenever the profile is saved, so browsers
 * fetch the new logo instead of keeping the cached icon.
 */
export function companyFaviconHref(company: Pick<CompanyProfile, 'logoUrl' | 'updatedAt'> | null | undefined): string | null {
  if (!company?.logoUrl?.trim()) return null;
  return company.updatedAt ? `/company-icon?v=${encodeURIComponent(company.updatedAt)}` : '/company-icon';
}
