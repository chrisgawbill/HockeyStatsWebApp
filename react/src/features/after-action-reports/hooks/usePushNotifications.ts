import { useCallback, useEffect, useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  deleteSubscription,
  saveSubscription,
  setAccountPush,
} from '@/features/after-action-reports/api/pushApi';
import {
  afterActionReportsKeys,
  afterActionReportsQueries,
} from '@/features/after-action-reports/api/afterActionReportsQueries';
import {
  derivePushStatus,
  getDeviceSubscription,
  pushSupported,
  readPermission,
  subscribeDevice,
  type PushStatus,
} from '@/features/after-action-reports/utils/pushNotifications';
import { isIosDevice, isStandaloneDisplay } from '@/lib/displayMode';

export interface PushNotificationsState {
  status: PushStatus;
  /** An enable/disable request is in flight. */
  busy: boolean;
  /** Last enable/disable failure, cleared on the next attempt. */
  error: string | null;
  enable: () => Promise<void>;
  disable: () => Promise<void>;
}

/** Whether this device can hold a push subscription without asking the user. */
function canSubscribeSilently(): boolean {
  return (
    pushSupported() &&
    readPermission() === 'granted' &&
    (!isIosDevice() || isStandaloneDisplay())
  );
}

/** Subscribes this device if needed and sends the subscription to the account. */
async function syncDeviceSubscription(
  token: string,
  publicKey: string,
): Promise<void> {
  const existing = await getDeviceSubscription();
  const subscription = existing ?? (await subscribeDevice(publicKey));
  try {
    await saveSubscription(token, subscription.toJSON());
  } catch (saveError) {
    if (!existing) await subscription.unsubscribe().catch(() => undefined);
    throw saveError;
  }
}

/** The message shown when turning notifications on or off failed. */
function describeSwitchFailure(turningOn: boolean): string {
  return turningOn
    ? "Couldn't turn on phone notifications. Try again."
    : "Couldn't turn off phone notifications. Try again.";
}

/** Removes this device's subscription from the account that just signed out. */
async function removeDeviceSubscription(endedToken: string): Promise<void> {
  const subscription = await getDeviceSubscription();
  if (!subscription) return;
  try {
    await deleteSubscription(endedToken, subscription.endpoint);
  } catch (error) {
    console.error('Failed to remove push subscription:', error);
  }
  await subscription.unsubscribe();
}

/**
 * Phone push for the signed-in user. Settings belong to the account: the
 * on/off control is the account-wide switch, read through
 * `afterActionReportsQueries.accountPush` and saved by one mutation that shows
 * a busy state (no optimistic flip: turning on asks for permission first).
 * A device whose browser already allows notifications is subscribed (or
 * re-synced) automatically on sign-in and on every load, without a prompt;
 * permission is only ever asked from `enable`. When the session ends, this
 * device's subscription is removed (best effort).
 */
export function usePushNotifications(
  token: string | null,
): PushNotificationsState {
  const client = useQueryClient();
  const [subscribed, setSubscribed] = useState(false);
  const [permission, setPermission] = useState(readPermission);
  const previousTokenRef = useRef<string | null>(null);
  // Writes run only while signed in, so the empty session is never sent.
  const sessionToken = token ?? '';
  const accountKey = afterActionReportsKeys.accountPush(sessionToken);

  // Config is only requested for signed-in users so visitors never wake the API.
  const { data: config } = useQuery({
    ...afterActionReportsQueries.pushConfig(),
    enabled: token !== null,
  });
  const { data: accountEnabled } = useQuery({
    ...afterActionReportsQueries.accountPush(sessionToken),
    enabled: token !== null && config?.enabled === true,
  });

  const switchMutation = useMutation({
    mutationFn: async (turnOn: boolean): Promise<boolean | null> => {
      if (!turnOn) return setAccountPush(sessionToken, false);
      const result = await Notification.requestPermission();
      setPermission(result);
      if (result !== 'granted' || !config?.publicKey) return null;
      await syncDeviceSubscription(sessionToken, config.publicKey);
      setSubscribed(true);
      return setAccountPush(sessionToken, true);
    },
    onSuccess: (enabled) => {
      if (enabled !== null) client.setQueryData(accountKey, enabled);
    },
    onError: (failure, turnOn) =>
      console.error(
        `Failed to turn ${turnOn ? 'on' : 'off'} phone notifications:`,
        failure,
      ),
    onSettled: () => client.invalidateQueries({ queryKey: accountKey }),
  });
  const { mutateAsync: saveSwitch, reset: resetSwitch } = switchMutation;

  // Automatic subscription: a device that already allows notifications is
  // (re)registered to this account; one that does not keeps its state.
  useEffect(() => {
    if (!token || !config?.enabled || !pushSupported()) return;
    let cancelled = false;
    setPermission(readPermission());
    (async () => {
      if (config.publicKey && canSubscribeSilently()) {
        await syncDeviceSubscription(token, config.publicKey);
      }
      const sub = await getDeviceSubscription();
      if (!cancelled) setSubscribed(sub !== null);
    })().catch((error) =>
      console.error('Failed to sync push subscription:', error),
    );
    return () => {
      cancelled = true;
    };
  }, [token, config]);

  // Sign-out: drop this device's subscription using the session being ended.
  useEffect(() => {
    const previous = previousTokenRef.current;
    previousTokenRef.current = token;
    if (token || !previous) return;
    setSubscribed(false);
    resetSwitch();
    removeDeviceSubscription(previous).catch((error) =>
      console.error('Push sign-out cleanup failed:', error),
    );
  }, [token, resetSwitch]);

  const enable = useCallback(async () => {
    if (!token || !config?.publicKey) return;
    await saveSwitch(true).catch(() => undefined);
  }, [token, config, saveSwitch]);

  // Off is account-wide: devices stay subscribed (so turning it back on needs
  // no prompt) but nothing is sent to any of them.
  const disable = useCallback(async () => {
    if (!token) return;
    await saveSwitch(false).catch(() => undefined);
  }, [token, saveSwitch]);

  const status = derivePushStatus({
    serverEnabled: token !== null && config?.enabled === true,
    supported: pushSupported(),
    ios: isIosDevice(),
    standalone: isStandaloneDisplay(),
    permission,
    subscribed,
    accountEnabled: token !== null && accountEnabled === true,
  });

  return {
    status,
    busy: switchMutation.isPending,
    error: switchMutation.isError
      ? describeSwitchFailure(switchMutation.variables)
      : null,
    enable,
    disable,
  };
}
