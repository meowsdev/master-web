'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

import { BrandLoader } from '@/components/ui/BrandLoader';
/**
 * Single Unified WhatsApp Login:
 * Redirects legacy /auth/login route directly to the main WhatsApp Web desktop interface.
 */
export default function LoginPage() {
  const router = useRouter();

  useEffect(() => {
    router.replace('/');
  }, [router]);

  return (
    <div className="flex h-screen w-screen items-center justify-center bg-surface dark:bg-[#0b141a]">
      <BrandLoader size={56} />
    </div>
  );
}
