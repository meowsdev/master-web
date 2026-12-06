'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

import { BrandLoader } from '@/components/ui/BrandLoader';
/**
 * Redirects legacy /orders page directly into the WhatsApp Web interface
 * where the OrdersDrawer opens natively without any external Navbar.
 */
export default function OrdersRedirectPage() {
  const router = useRouter();

  useEffect(() => {
    router.replace('/?view=orders');
  }, [router]);

  return (
    <div className="flex h-screen w-screen items-center justify-center bg-surface dark:bg-[#0b141a]">
      <BrandLoader size={56} />
    </div>
  );
}
