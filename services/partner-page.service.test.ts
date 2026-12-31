import { afterEach, describe, expect, it, vi } from 'vitest';
import { partnerPageService } from './partner-page.service';

/*
 * The one thing these calls must get right: they are made from the website's **server**, so unless the
 * visitor's own headers are forwarded the backend counts our machine instead of the person -- one visitor
 * key for every visitor, and not one preview fetcher filtered out.
 */
const lastRequest = () => {
  const mock = globalThis.fetch as unknown as ReturnType<typeof vi.fn>;
  return mock.mock.calls[0] as [string, RequestInit];
};

const answering = (status: number, body: unknown = {}) =>
  vi.fn().mockResolvedValue({ ok: status >= 200 && status < 300, json: async () => body });

afterEach(() => vi.unstubAllGlobals());

describe('partnerPageService.get', () => {
  it("forwards the visitor's address, browser, referrer and prefetch headers", async () => {
    vi.stubGlobal('fetch', answering(200, { userId: 'u1' }));

    await partnerPageService.get('rahim', {
      'x-forwarded-for': '203.0.113.9',
      'user-agent': 'Mozilla/5.0 Chrome/120',
      referer: 'https://m.facebook.com/',
      'sec-purpose': 'prefetch',
    });

    expect(lastRequest()[1].headers).toEqual({
      'x-forwarded-for': '203.0.113.9',
      'user-agent': 'Mozilla/5.0 Chrome/120',
      referer: 'https://m.facebook.com/',
      'sec-purpose': 'prefetch',
    });
  });

  it('leaves out a header the visitor did not send, rather than forwarding an empty one', async () => {
    vi.stubGlobal('fetch', answering(200, { userId: 'u1' }));

    await partnerPageService.get('rahim', { 'user-agent': 'Mozilla/5.0' });

    expect(lastRequest()[1].headers).toEqual({ 'user-agent': 'Mozilla/5.0' });
  });

  it('carries the click through, so the click and the arrival are one person', async () => {
    vi.stubGlobal('fetch', answering(200, { userId: 'u1' }));

    await partnerPageService.get('rahim', {}, 'visit-1');

    expect(lastRequest()[0]).toContain('/partner-page/rahim?v=visit-1');
  });

  it('escapes a username rather than pasting it into the address', async () => {
    vi.stubGlobal('fetch', answering(200, {}));

    await partnerPageService.get('a/../b', {});

    expect(lastRequest()[0]).toContain('/partner-page/a%2F..%2Fb');
  });

  it('answers null when the profile is not there, so the page can be a 404', async () => {
    vi.stubGlobal('fetch', answering(404));

    expect(await partnerPageService.get('nobody', {})).toBeNull();
  });
});

describe('partnerPageService.click', () => {
  it('posts, and never caches, so a CDN cannot serve one counted click twice', async () => {
    vi.stubGlobal('fetch', answering(200, { visitId: 'v1', username: 'rahim' }));

    const result = await partnerPageService.click('ab23cd45', { 'user-agent': 'Mozilla/5.0' });

    const [url, init] = lastRequest();
    expect(url).toContain('/partner-page/clicks/ab23cd45');
    expect(init.method).toBe('POST');
    expect(init.cache).toBe('no-store');
    expect(result).toEqual({ visitId: 'v1', username: 'rahim' });
  });

  it('answers null for a code nobody holds, so the link lands on the home page', async () => {
    vi.stubGlobal('fetch', answering(404));

    expect(await partnerPageService.click('nope', {})).toBeNull();
  });
});
