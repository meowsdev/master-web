'use client';

import { Dispatch, SetStateAction, useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { translate } from '@/lib/i18n';
import { apiErrorMessage } from '@/lib/api-error';
import { RailTab } from '@/types/super-app.types';
import { useOpenDirectThread } from './useInbox';

interface Options {
  isAuthenticated: boolean;
  setActiveRailTab: Dispatch<SetStateAction<RailTab>>;
  openThread: (conversationId: string) => void;
  onOpenAuth: () => void;
}

/** The partner the address asked to write to, read before anything can take it out of the address again. */
const partnerAskedFor = () =>
  typeof window === 'undefined' ? null : new URLSearchParams(window.location.search).get('message');

/*
 * Arriving from a partner's public page (`/p/<username>`, 2026-12-31). Its one button lands here as
 * `/?message=<partner user id>`, meaning "open my chat with this partner" — so the visitor the partner
 * brought in starts talking instead of landing on the catalog and having to find them again.
 *
 * The id is taken out of the address straight away, as a payment's answer is (`OnlinePaymentReturn`),
 * so a refresh or a back does not open the thread a second time. It is then held until there is an
 * account to open it with: a signed-out visitor gets the login, and the thread opens by itself once
 * they are in.
 */
export function useInboxDeepLink({ isAuthenticated, setActiveRailTab, openThread, onOpenAuth }: Options) {
  const [askedFor] = useState(partnerAskedFor);
  const opened = useRef(false);
  const { mutate: openDirectThread } = useOpenDirectThread();

  // Leave the address clean, whatever happens next.
  useEffect(() => {
    if (!askedFor) return;
    const url = new URL(window.location.href);
    url.searchParams.delete('message');
    window.history.replaceState(window.history.state, '', url);
  }, [askedFor]);

  useEffect(() => {
    if (!askedFor || opened.current) return;

    if (!isAuthenticated) {
      onOpenAuth();
      return;
    }

    opened.current = true;
    openDirectThread(
      { partnerId: askedFor },
      {
        onSuccess: (session) => {
          setActiveRailTab('INBOX');
          openThread(session.id);
        },
        // A partner or a member of the office opening another partner's link is refused by the backend
        // ("Only a client can start a chat with a partner"), and that is the sentence worth showing.
        onError: (error) => toast.error(apiErrorMessage(error, translate('Could not open this chat'))),
      }
    );
  }, [askedFor, isAuthenticated, onOpenAuth, openDirectThread, openThread, setActiveRailTab]);
}
