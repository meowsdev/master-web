/*
 * The one copyright line, written once so every footer reads the same (owner, 2026-12-17): the website's footer,
 * the logged-out landing's last page and the Support drawer's end. The company's name comes from the database;
 * before an admin has set it the line stands on its own, which is how a bare year is avoided.
 */
export function copyrightLine(companyName?: string | null): string {
  const name = companyName?.trim();
  return `© ${new Date().getFullYear()}${name ? ` ${name}` : ''}. All rights reserved.`;
}
