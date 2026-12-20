import {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { getServiceWorkerContainer } from '@/lib/serviceWorker';
import { useAuth } from '@/lib/auth/AuthContext';
import { useOptimisticMutation } from '@/lib/optimisticMutation';
import {
  markAfterActionReportRead,
  markAllAfterActionReportsRead,
} from '@/features/after-action-reports/api/afterActionReportsApi';
import {
  afterActionReportsKeys,
  afterActionReportsQueries,
} from '@/features/after-action-reports/api/afterActionReportsQueries';
import {
  AFTER_ACTION_REPORT_LEAGUE,
  type AfterActionReport,
  type AfterActionReportInbox,
} from '@/features/after-action-reports/types/afterActionReport';
import { getGamePagePath } from '@/domain/gamePath';
import {
  usePushNotifications,
  type PushNotificationsState,
} from '@/features/after-action-reports/hooks/usePushNotifications';
import {
  alertContent,
  alertPermission,
  planAlerts,
  readRememberedAlerts,
  storeRememberedAlerts,
  type AlertPermission,
} from '@/features/after-action-reports/utils/browserAlerts';

export interface AfterActionReportsState {
  reports: AfterActionReport[];
  unreadCount: number;
  alertPermission: AlertPermission;
  /** Marks a report read; the caller navigates to the game. */
  markRead: (gameId: number) => void;
  markAllRead: () => void;
  enableAlerts: () => Promise<void>;
  /** Phone (Web Push) notifications for this device. */
  push: PushNotificationsState;
}

export interface AfterActionReportsProviderProps {
  /**
   * Changes each time the fan follows or unfollows a team. Reports cover the
   * followed teams, so the inbox refreshes when it changes.
   */
  teamListRevision: number;
  children: ReactNode;
}

const AfterActionReportsContext = createContext<AfterActionReportsState | null>(
  null,
);

const NO_REPORTS: AfterActionReport[] = [];

/** The inbox with the given games' reports marked read (all when null). */
function withGamesRead(
  inbox: AfterActionReportInbox,
  gameIds: number[] | null,
): AfterActionReportInbox {
  const reports = inbox.reports.map((report) =>
    gameIds === null || gameIds.includes(report.gameId)
      ? { ...report, read: true }
      : report,
  );
  return {
    reports,
    unreadCount: reports.filter((report) => !report.read).length,
  };
}

/** Opens a game's detail page from a report alert or notification. */
function openReportGame(gameId: number) {
  window.location.hash = `#${getGamePagePath(gameId, AFTER_ACTION_REPORT_LEAGUE)}`;
}

/**
 * Raises one browser alert for reports not alerted in this browser yet,
 * unless phone push is on (it would duplicate it) or alerts are not allowed.
 * Clicking the alert opens the game and marks its report read.
 */
function raiseReportAlert(
  reports: AfterActionReport[],
  isPushOn: boolean,
  markRead: (gameId: number) => void,
) {
  const plan = planAlerts(reports, readRememberedAlerts());
  storeRememberedAlerts(plan.remembered);
  if (plan.fresh.length === 0 || isPushOn || alertPermission() !== 'granted') {
    return;
  }

  const { title, body, gameId } = alertContent(plan.fresh);
  try {
    const alert = new Notification(title, {
      body,
      tag: gameId ? `aar-${gameId}` : 'aar-summary',
      icon: plan.fresh[0].homeLogo || undefined,
    });
    alert.onclick = () => {
      window.focus();
      alert.close();
      if (gameId === null) return;
      openReportGame(gameId);
      markRead(gameId);
    };
  } catch (error) {
    // Some mobile browsers only allow notifications from a service worker.
    console.error('After Action Report alert failed:', error);
  }
}

/**
 * Refreshes the inbox when the service worker says a report was read on this
 * device, and opens a game whose notification was tapped.
 */
function useReportMessages(token: string | null) {
  const client = useQueryClient();
  useEffect(() => {
    const serviceWorker = getServiceWorkerContainer();
    if (!serviceWorker) return;
    const onMessage = (event: MessageEvent) => {
      const data = event.data as { type?: string; gameId?: unknown } | null;
      if (data?.type === 'aar-navigate' && data.gameId != null) {
        openReportGame(Number(data.gameId));
      } else if (data?.type === 'aar-report-read' && token) {
        client.invalidateQueries({
          queryKey: afterActionReportsKeys.inbox(token),
        });
      }
    };
    serviceWorker.addEventListener('message', onMessage);
    return () => serviceWorker.removeEventListener('message', onMessage);
  }, [client, token]);
}

/**
 * Refreshes the inbox when the followed teams change (reports follow them),
 * not on the first render.
 */
function useRefreshOnTeamListChange(
  token: string | null,
  teamListRevision: number,
) {
  const client = useQueryClient();
  const seenRevisionRef = useRef(teamListRevision);
  useEffect(() => {
    if (seenRevisionRef.current === teamListRevision) return;
    seenRevisionRef.current = teamListRevision;
    if (token) {
      client.invalidateQueries({
        queryKey: afterActionReportsKeys.inbox(token),
      });
    }
  }, [client, token, teamListRevision]);
}

/** Forgets which reports this browser alerted once the session ends. */
function useForgetAlertsOnSignOut(token: string | null) {
  const previousTokenRef = useRef<string | null>(null);
  useEffect(() => {
    const previous = previousTokenRef.current;
    previousTokenRef.current = token;
    if (!token && previous) storeRememberedAlerts(null);
  }, [token]);
}

/**
 * The After Action Report inbox for the signed-in user, read through
 * `afterActionReportsQueries.inbox` (polled every 5 minutes while visible,
 * refreshed on focus and when the followed teams change). New unread reports
 * raise a browser alert once per browser when the user has granted
 * permission; clicking it opens the game's detail page. Read marks are
 * optimistic mutations that roll back when the save fails.
 */
export function AfterActionReportsProvider({
  teamListRevision,
  children,
}: AfterActionReportsProviderProps) {
  const { token } = useAuth();
  // Writes run only while signed in, so the empty session is never sent.
  const sessionToken = token ?? '';
  const [permission, setPermission] = useState<AlertPermission>(() =>
    alertPermission(),
  );
  const inboxQuery = useQuery({
    ...afterActionReportsQueries.inbox(sessionToken),
    enabled: token !== null,
  });
  const reports = (token ? inboxQuery.data?.reports : undefined) ?? NO_REPORTS;
  const push = usePushNotifications(token);
  const isPushOn = push.status === 'on';
  useReportMessages(token);
  useRefreshOnTeamListChange(token, teamListRevision);
  useForgetAlertsOnSignOut(token);

  const inboxKey = afterActionReportsKeys.inbox(sessionToken);
  const { mutate: saveGameRead } = useOptimisticMutation({
    queryKey: inboxKey,
    save: (gameId: number) => markAfterActionReportRead(sessionToken, gameId),
    showOptimistic: (current: AfterActionReportInbox, gameId) =>
      withGamesRead(current, [gameId]),
    failureDescription: 'mark After Action Report read',
  });
  const { mutate: saveAllRead } = useOptimisticMutation({
    queryKey: inboxKey,
    save: () => markAllAfterActionReportsRead(sessionToken),
    showOptimistic: (current: AfterActionReportInbox) =>
      withGamesRead(current, null),
    showSaved: (_current, saved) => saved,
    failureDescription: 'mark After Action Reports read',
  });

  const markRead = useCallback(
    (gameId: number) => {
      if (token) saveGameRead(gameId);
    },
    [token, saveGameRead],
  );

  const markAllRead = useCallback(() => {
    if (token) saveAllRead();
  }, [token, saveAllRead]);

  // Alerts outlive the render that raised them, so they read the current
  // push state and session rather than those captured when they were shown.
  const isPushOnRef = useRef(isPushOn);
  isPushOnRef.current = isPushOn;
  const markReadRef = useRef(markRead);
  markReadRef.current = markRead;
  useEffect(() => {
    if (!inboxQuery.data) return;
    raiseReportAlert(inboxQuery.data.reports, isPushOnRef.current, (gameId) =>
      markReadRef.current(gameId),
    );
  }, [inboxQuery.data]);

  const enableAlerts = useCallback(async () => {
    if (typeof Notification === 'undefined') return;
    const result = await Notification.requestPermission();
    setPermission(result);
    if (result === 'granted') {
      try {
        new Notification('Browser alerts are on', {
          body: "We'll ping you here when a favorite team's After Action Report is ready.",
          tag: 'aar-enabled',
        });
      } catch {
        // Confirmation is optional.
      }
    }
  }, []);

  const value = useMemo<AfterActionReportsState>(
    () => ({
      reports,
      unreadCount: reports.filter((report) => !report.read).length,
      alertPermission: permission,
      markRead,
      markAllRead,
      enableAlerts,
      push,
    }),
    [reports, permission, markRead, markAllRead, enableAlerts, push],
  );

  return (
    <AfterActionReportsContext.Provider value={value}>
      {children}
    </AfterActionReportsContext.Provider>
  );
}

export function useAfterActionReports(): AfterActionReportsState {
  const context = useContext(AfterActionReportsContext);
  if (!context) {
    throw new Error(
      'useAfterActionReports must be used within an AfterActionReportsProvider',
    );
  }
  return context;
}
