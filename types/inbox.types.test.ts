import { describe, expect, it } from 'vitest';
import { othersideOf, totalUnread, type InboxThread } from './inbox.types';

const CLIENT = { id: 'client-1', name: 'Karim', profilePhoto: null };
const PARTNER = { id: 'partner-1', name: 'Rahim', profilePhoto: '/uploads/p.webp' };

const thread = (over: Partial<InboxThread> = {}): InboxThread => ({
  id: 'thread-1',
  updatedAt: '2026-12-31T10:00:00.000Z',
  directPartnerId: PARTNER.id,
  unreadCount: 0,
  lastMessage: null,
  clientUser: CLIENT,
  partnerUser: PARTNER,
  ...over,
});

describe('othersideOf', () => {
  it('gives the client the partner, and the partner the client', () => {
    expect(othersideOf(thread(), CLIENT.id)).toMatchObject({ id: PARTNER.id, name: 'Rahim', photoUrl: '/uploads/p.webp' });
    expect(othersideOf(thread(), PARTNER.id)).toMatchObject({ id: CLIENT.id, name: 'Karim', photoUrl: null });
  });

  // The bug this replaced: one fallback word for both sides meant a partner's list named every
  // nameless client "Partner" — after themselves.
  it('names a nameless account by what it is in this thread, per side', () => {
    const noNames = thread({ clientUser: { ...CLIENT, name: null }, partnerUser: { ...PARTNER, name: '   ' } });
    expect(othersideOf(noNames, CLIENT.id).name).toBe('Partner');
    expect(othersideOf(noNames, PARTNER.id).name).toBe('Client');
  });

  // Staff are neither side, so the viewer matches nobody and they are shown the client.
  it('shows a staff viewer the client side', () => {
    expect(othersideOf(thread(), 'admin-9')).toMatchObject({ id: CLIENT.id, name: 'Karim' });
  });

  it('survives a side the row does not carry', () => {
    expect(othersideOf(thread({ partnerUser: null }), CLIENT.id)).toMatchObject({ id: '', name: 'Partner', photoUrl: null });
  });
});

describe('totalUnread', () => {
  it('adds up the viewer\u2019s own unread', () => {
    expect(totalUnread([thread({ unreadCount: 2 }), thread({ unreadCount: 3 })])).toBe(5);
  });

  it('is zero for no threads and for threads nobody has written in', () => {
    expect(totalUnread([])).toBe(0);
    expect(totalUnread([thread(), thread()])).toBe(0);
  });

  it('ignores a count the server left out', () => {
    expect(totalUnread([thread({ unreadCount: undefined as unknown as number }), thread({ unreadCount: 4 })])).toBe(4);
  });
});
