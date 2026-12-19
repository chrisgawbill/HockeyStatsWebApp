import { del, getWithRetry, post, put } from '@/lib/apiClient';
import { READ_RETRY_POLICY } from '@/config/queryDefaults';
import { authHeader } from '@/lib/auth/authApi';

export interface PushConfig {
  enabled: boolean;
  publicKey: string | null;
}

/** Whether the API has Web Push configured, and its VAPID public key. */
export function fetchPushConfig(): Promise<PushConfig> {
  return getWithRetry<PushConfig>(READ_RETRY_POLICY, '/api/push/config');
}

/** Registers this device (`PushSubscription.toJSON()`) for the signed-in user. */
export async function saveSubscription(
  token: string,
  subscription: PushSubscriptionJSON,
): Promise<void> {
  await post<unknown>(
    '/api/push/subscriptions',
    subscription,
    authHeader(token),
  );
}

/** The account-wide notifications switch (every device, every push). */
export async function fetchAccountPush(token: string): Promise<boolean> {
  const { enabled } = await getWithRetry<{ enabled: boolean }>(
    READ_RETRY_POLICY,
    '/api/push/notifications',
    undefined,
    authHeader(token),
  );
  return enabled;
}

export async function setAccountPush(
  token: string,
  enabled: boolean,
): Promise<boolean> {
  const result = await put<{ enabled: boolean }>(
    '/api/push/notifications',
    { enabled },
    authHeader(token),
  );
  return result.enabled;
}

export async function deleteSubscription(
  token: string,
  endpoint: string,
): Promise<void> {
  await del<unknown>('/api/push/subscriptions', authHeader(token), {
    endpoint,
  });
}
