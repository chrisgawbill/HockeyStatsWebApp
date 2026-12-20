import { describe, expect, it } from 'vitest';
import { QueryClient } from '@tanstack/react-query';
import { USER_DATA } from '@/config/queryDefaults';
import { removeOtherSessionsUserData } from '@/app/UserDataScope';

/** A client with user data for two sessions and one shared query. */
function clientWithSessions() {
  const client = new QueryClient();
  const cache = client.getQueryCache();
  for (const token of ['token-a', 'token-b']) {
    cache
      .build(client, {
        queryKey: ['favoriteTeams', 'snapshot', token],
        meta: { [USER_DATA]: true },
      })
      .setData([]);
  }
  client.setQueryData(['schedule', 'season'], []);
  return client;
}

function listKeys(client: QueryClient) {
  return client
    .getQueryCache()
    .getAll()
    .map((query) => query.queryKey.join('/'));
}

describe('removeOtherSessionsUserData', () => {
  it('ARCH-11 leaves no user data in the cache after sign-out', () => {
    const client = clientWithSessions();

    removeOtherSessionsUserData(client, null);

    expect(listKeys(client)).toEqual(['schedule/season']);
  });

  it("ARCH-11 keeps the active session's data and drops another account's", () => {
    const client = clientWithSessions();

    removeOtherSessionsUserData(client, 'token-b');

    expect(listKeys(client)).toEqual([
      'favoriteTeams/snapshot/token-b',
      'schedule/season',
    ]);
  });
});
