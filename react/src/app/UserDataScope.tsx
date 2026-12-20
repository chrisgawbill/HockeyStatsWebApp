import { ReactNode, useEffect } from 'react';
import { QueryClient, useQueryClient } from '@tanstack/react-query';
import { USER_DATA } from '@/config/queryDefaults';
import { useAuth } from '@/lib/auth/AuthContext';

/**
 * Removes every query flagged USER_DATA whose key does not hold
 * `activeToken`: all of them after sign-out (null), another account's after
 * a switch. The active session's queries stay, since they may already be on
 * screen.
 */
export function removeOtherSessionsUserData(
  client: QueryClient,
  activeToken: string | null,
): void {
  client.removeQueries({
    predicate: (query) =>
      query.meta?.[USER_DATA] === true &&
      (activeToken === null || !query.queryKey.includes(activeToken)),
  });
}

/**
 * Keeps the signed-in user's data in the cache only while they are signed
 * in: when the session ends or changes, the previous session's user data is
 * removed.
 */
export default function UserDataScope({ children }: { children: ReactNode }) {
  const client = useQueryClient();
  const { token } = useAuth();

  useEffect(() => {
    removeOtherSessionsUserData(client, token);
  }, [client, token]);

  return children;
}
