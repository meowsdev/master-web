import { describe, expect, it } from 'vitest';
import { apiErrorMessage } from './api-error';

/*
 * This helper exists because NestJS answers a validation error with a **list**, not a sentence. Code that
 * read `response.data.message` as a string and called `.trim()` on it crashed a whole sidebar once; these
 * tests are what stop that shape coming back.
 */
describe('apiErrorMessage', () => {
  it('reads a plain sentence', () => {
    const error = { response: { data: { message: 'Only a client can start a chat with a partner' } } };
    expect(apiErrorMessage(error, 'fallback')).toBe('Only a client can start a chat with a partner');
  });

  it("reads the first line of NestJS's validation list", () => {
    const error = { response: { data: { message: ['partnerId must be a UUID', 'serviceId must be a UUID'] } } };
    expect(apiErrorMessage(error, 'fallback')).toBe('partnerId must be a UUID');
  });

  it('falls back on an empty list, rather than answering with nothing', () => {
    expect(apiErrorMessage({ response: { data: { message: [] } } }, 'fallback')).toBe('fallback');
  });

  it('falls back on every shape that carries no message', () => {
    expect(apiErrorMessage(null, 'fallback')).toBe('fallback');
    expect(apiErrorMessage(undefined, 'fallback')).toBe('fallback');
    expect(apiErrorMessage(new Error('a network error'), 'fallback')).toBe('fallback');
    expect(apiErrorMessage({ response: {} }, 'fallback')).toBe('fallback');
    expect(apiErrorMessage({ response: { data: { message: '' } } }, 'fallback')).toBe('fallback');
  });
});
