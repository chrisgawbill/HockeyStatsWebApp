import { beforeEach, describe, expect, it, vi } from 'vitest';

import { getWithRetry, post, put } from '@/test/fixtures/apiClient';

vi.mock('@/lib/apiClient', () => import('@/test/fixtures/apiClient'));

import { discordSignIn, fetchSession, googleSignIn } from '@/lib/auth/authApi';
import { ApiError } from '@/lib/apiClient';

/** A stand-in read budget; the app passes READ_RETRY_POLICY. */
const sessionRetryPolicy = { retryDelaysMs: [1_000], retryableStatuses: [503] };

describe('authApi', () => {
  beforeEach(() => {
    getWithRetry.mockReset();
    post.mockReset();
    put.mockReset();
  });

  it('googleSignIn POSTs the credential; fetchSession GETs with a bearer header', async () => {
    post.mockResolvedValue({ token: 'abc', email: 'chris@example.com' });

    const result = await googleSignIn('google-credential');

    expect(post).toHaveBeenCalledWith('/api/auth/google', {
      credential: 'google-credential',
    });
    expect(result).toEqual({ token: 'abc', email: 'chris@example.com' });

    // fetchSession GETs /api/auth/me with a bearer header.
    getWithRetry.mockResolvedValue({ email: 'chris@example.com' });

    const session = await fetchSession('token-1', sessionRetryPolicy);

    expect(getWithRetry).toHaveBeenCalledWith(
      sessionRetryPolicy,
      '/api/auth/me',
      undefined,
      {
        headers: { Authorization: 'Bearer token-1' },
      },
    );
    expect(session).toEqual({ email: 'chris@example.com' });
  });

  it('discordSignIn POSTs the code, verifier and redirect URI', async () => {
    post.mockResolvedValue({ token: 'abc', email: 'fan@example.com' });

    const result = await discordSignIn({
      code: 'discord-code',
      codeVerifier: 'v'.repeat(43),
      redirectUri: 'https://example.com/HockeyStatsWebApp/',
    });

    expect(post).toHaveBeenCalledWith('/api/auth/discord', {
      code: 'discord-code',
      codeVerifier: 'v'.repeat(43),
      redirectUri: 'https://example.com/HockeyStatsWebApp/',
    });
    expect(result).toEqual({ token: 'abc', email: 'fan@example.com' });
  });

  it('fetchSession returns null on a 401 and rethrows other errors', async () => {
    getWithRetry.mockRejectedValue(new ApiError(401, 'Unauthorized'));
    await expect(
      fetchSession('expired-token', sessionRetryPolicy),
    ).resolves.toBeNull();

    for (const error of [
      new ApiError(500, 'Server Error'),
      new Error('network down'),
    ]) {
      getWithRetry.mockRejectedValue(error);
      await expect(fetchSession('token-1', sessionRetryPolicy)).rejects.toBe(
        error,
      );
    }
  });
});
