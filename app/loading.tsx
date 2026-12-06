import { AppShellLoading } from '@/components/ui/AppShellLoading';

/** Next.js' route loading UI (a Suspense boundary): the app's frame with each area waiting, not a full-page spinner. */
export default function Loading() {
  return <AppShellLoading />;
}
