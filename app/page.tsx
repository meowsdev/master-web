'use client';

import { SuperAppShell } from '@/components/super-app/SuperAppShell';

/*
 * The app's own address. The whole of it is `components/super-app/SuperAppShell.tsx`, and not this file,
 * because a partner's share link (`app/p/[username]`) renders the very same shell with their profile in
 * the middle -- and one route file may not import another route's page.
 */
export default function Page() {
  return <SuperAppShell />;
}
