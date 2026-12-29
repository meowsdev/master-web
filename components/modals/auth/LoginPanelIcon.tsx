import Image from 'next/image';

/*
 * The Login panel's mark: the brand's own static login icon (owner, 2026-12-29), like the rail's BrandLogo and the
 * favicon. It stands on its own — no circle and no border around it. The company logo an admin uploads on the
 * Company Profile is not used here; it shows only in Support.
 */
export function LoginPanelIcon() {
  // The file is 52 x 80, so 120px tall keeps its shape.
  return <Image src="/welcome/login-icon.svg" alt="" width={64} height={120} priority className="shrink-0" />;
}
