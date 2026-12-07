'use client';

import { useEffect, useState } from 'react';
import { useQueries } from '@tanstack/react-query';
import { supportChatService } from '@/services/support-chat.service';
import { SupportMemberRole } from '@/types/support-chat.types';

const SUPPORT_ROLES: SupportMemberRole[] = ['CUSTOMER', 'PROVIDER', 'TECHNICIAN'];

/**
 * The search words as a phone number (digits only, so "01844 909-222" and "+8801844…" both find the saved number), or
 * null when it is not a number or too short to point at one person.
 */
export function phoneSearchTerm(search: string): string | null {
  const trimmed = search.trim();
  if (!/^[+\d\s-]+$/.test(trimmed)) return null;
  const digits = trimmed.replace(/\D/g, '');
  return digits.length >= 6 ? digits : null;
}

function useDebounced<T>(value: T, ms: number): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), ms);
    return () => clearTimeout(timer);
  }, [value, ms]);
  return debounced;
}

/*
 * Support page (owner, 2026-12-07): a phone number typed once finds its owner in whichever list they are. When the list
 * on screen has nobody with that number, the other two are asked, and the page moves to the first one that has them
 * (the search stays, so they are listed there). Same cache keys as the lists, so the new tab shows them at once.
 */
export function usePhoneTabJump({
  userId,
  role,
  searchQuery,
  currentCount,
  isCurrentLoading,
  onJump,
}: {
  userId: string;
  role: SupportMemberRole;
  searchQuery: string;
  currentCount: number;
  isCurrentLoading: boolean;
  onJump?: (role: SupportMemberRole) => void;
}) {
  const phone = phoneSearchTerm(searchQuery);
  const settledPhone = useDebounced(phone, 400);
  const isEnabled = Boolean(onJump) && settledPhone !== null && settledPhone === phone && !isCurrentLoading && currentCount === 0;
  const otherRoles = SUPPORT_ROLES.filter((other) => other !== role);
  const results = useQueries({
    queries: otherRoles.map((other) => ({
      queryKey: ['support-directory', userId, other, settledPhone ?? ''],
      queryFn: () => supportChatService.getDirectory(other, settledPhone ?? ''),
      enabled: isEnabled,
    })),
  });
  const foundIn = isEnabled ? otherRoles.find((_, index) => (results[index].data?.length ?? 0) > 0) : undefined;

  useEffect(() => {
    if (foundIn) onJump?.(foundIn);
  }, [foundIn, onJump]);
}
