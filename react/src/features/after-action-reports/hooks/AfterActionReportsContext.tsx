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
import { getServiceWorkerContainer } from '@/lib/serviceWorker';
import { useAuth } from '@/lib/auth/AuthContext';
import {
  fetchAfterActionReports,
  markAfterActionReportRead,
  markAllAfterActionReportsRead,
} from '@/features/after-action-reports/api/afterActionReportsApi';
import {
  AFTER_ACTION_REPORT_LEAGUE,
  type AfterActionReport,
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

/** Background refresh cadence while a tab is open. */
const POLL_INTERVAL_MS = 5 * 60 * 1000;
/** Returning to the tab refreshes at most this often. */
const FOCUS_REFRESH_MIN_MS = 60 * 1000;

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

function withReadFlag(reports: AfterActionReport[], gameId: number) {
  return reports.map((report) =>
    report.gameId === gameId ? { ...report, read: true } : report,
  );
}

/**
 * The After Action Report inbox for the signed-in user. Reports are fetched on
 * sign-in, every few minutes while the tab is open, and when the tab regains
 * focus. New unread reports raise a browser alert once per browser when the
 * user has granted permission; clicking it opens the game's detail page.
 */
export function AfterActionReportsProvider({
  teamListRevision,
  children,
}: AfterActionReportsProviderProps) {
  const { token } = useAuth();
  const [reports, setReports] = useState<AfterActionReport[]>([]);
  const [permission, setPermission] = useState<AlertPermission>(() =>
    alertPermission(),
  );
  const lastFetchRef = useRef(0);
  const previousTokenRef = useRef<string | null>(null);
  const teamListRevisionRef = useRef(teamListRevision);
  // Alerts outlive the render that raised them, so their click handler reads
  // the current session rather than the one captured when they were shown.
  const tokenRef = useRef(token);
  tokenRef.current = token;
  const push = usePushNotifications(token);
  // With push on, tab-only browser alerts would duplicate it.
  const pushOnRef = useRef(false);
  pushOnRef.current = push.status === 'on';

  const applyReports = useCallback((next: AfterActionReport[]) => {
    setReports(next);
    const plan = planAlerts(next, readRememberedAlerts());
    storeRememberedAlerts(plan.remembered);
    if (
      plan.fresh.length === 0 ||
      pushOnRef.current ||
      alertPermission() !== 'granted'
    ) {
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
        window.location.hash = `#${getGamePagePath(
          gameId,
          AFTER_ACTION_REPORT_LEAGUE,
        )}`;
        const activeToken = tokenRef.current;
        if (!activeToken) return;
        setReports((current) => withReadFlag(current, gameId));
        markAfterActionReportRead(activeToken, gameId).catch((error) =>
          console.error('Failed to mark After Action Report read:', error),
        );
      };
    } catch (error) {
      // Some mobile browsers only allow notifications from a service worker.
      console.error('After Action Report alert failed:', error);
    }
  }, []);

  const refreshReports = useCallback(
    async (activeToken: string) => {
      lastFetchRef.current = Date.now();
      try {
        const inbox = await fetchAfterActionReports(activeToken);
        applyReports(inbox.reports);
      } catch (error) {
        console.error('Failed to load After Action Reports:', error);
      }
    },
    [applyReports],
  );

  useEffect(() => {
    const previous = previousTokenRef.current;
    previousTokenRef.current = token;
    if (!token) {
      setReports([]);
      if (previous) storeRememberedAlerts(null);
      return;
    }

    refreshReports(token);

    const interval = window.setInterval(() => {
      if (document.visibilityState === 'visible') refreshReports(token);
    }, POLL_INTERVAL_MS);
    const onVisible = () => {
      if (
        document.visibilityState === 'visible' &&
        Date.now() - lastFetchRef.current > FOCUS_REFRESH_MIN_MS
      ) {
        refreshReports(token);
      }
    };
    document.addEventListener('visibilitychange', onVisible);

    return () => {
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [token, refreshReports]);

  // The service worker tells open tabs when a notification was tapped.
  useEffect(() => {
    const serviceWorker = getServiceWorkerContainer();
    if (!serviceWorker) return;
    const onMessage = (event: MessageEvent) => {
      const data = event.data as { type?: string; gameId?: unknown } | null;
      if (data?.type === 'aar-navigate' && data.gameId != null) {
        window.location.hash = `#${getGamePagePath(
          Number(data.gameId),
          AFTER_ACTION_REPORT_LEAGUE,
        )}`;
      } else if (data?.type === 'aar-report-read' && tokenRef.current) {
        refreshReports(tokenRef.current);
      }
    };
    serviceWorker.addEventListener('message', onMessage);
    return () => serviceWorker.removeEventListener('message', onMessage);
  }, [refreshReports]);

  // Following or unfollowing a team changes which games get reports.
  useEffect(() => {
    if (teamListRevisionRef.current === teamListRevision) return;
    teamListRevisionRef.current = teamListRevision;
    if (tokenRef.current) refreshReports(tokenRef.current);
  }, [teamListRevision, refreshReports]);

  const markRead = useCallback(
    (gameId: number) => {
      if (!token) return;
      setReports((current) => withReadFlag(current, gameId));
      markAfterActionReportRead(token, gameId).catch((error) =>
        console.error('Failed to mark After Action Report read:', error),
      );
    },
    [token],
  );

  const markAllRead = useCallback(() => {
    if (!token) return;
    setReports((current) => current.map((r) => ({ ...r, read: true })));
    markAllAfterActionReportsRead(token)
      .then((inbox) => setReports(inbox.reports))
      .catch((error) =>
        console.error('Failed to mark After Action Reports read:', error),
      );
  }, [token]);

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
