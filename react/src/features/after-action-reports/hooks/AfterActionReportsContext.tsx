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
import { ApiError } from '@/lib/apiClient';
import { useAuth } from '@/lib/auth/AuthContext';
import {
  addFavorite,
  clearPrimaryTeam,
  dismissTrimNotice as dismissTrimNoticeRequest,
  fetchAfterActionReports,
  fetchFavorites,
  markAfterActionReportRead,
  markAllAfterActionReportsRead,
  removeFavorite,
  setFavoritePushMuted,
  setPrimaryTeam,
  updateFavoriteTeamCategory,
} from '@/features/after-action-reports/api/afterActionReportsApi';
import {
  AFTER_ACTION_REPORT_LEAGUE,
  type AfterActionReport,
  type FavoriteTeam,
  type TrimNotice,
} from '@/features/after-action-reports/types/afterActionReport';
import {
  readFavoriteTeamLimit,
  type FavoriteTeamLimit,
} from '@/features/after-action-reports/utils/favoriteTeamLimit';
import {
  DEFAULT_FAN_TIER,
  type FavoriteCategory,
} from '@/lib/favoriteCategory';
import { getGamePagePath } from '@/lib/gamePath';
import type { League } from '@/lib/league';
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
import {
  saveFavoritesWithRollback,
  supportsPrimaryTeam,
  withPrimaryTeam,
} from '@/features/after-action-reports/utils/favoriteTeamUpdates';

/** Background refresh cadence while a tab is open. */
const POLL_INTERVAL_MS = 5 * 60 * 1000;
/** Returning to the tab refreshes at most this often. */
const FOCUS_REFRESH_MIN_MS = 60 * 1000;

/**
 * Thrown by `toggleFavorite` when the API refused a team past its league's
 * limit; `limit` names the league and the limit.
 */
export class FavoriteTeamLimitError extends Error {
  constructor(public readonly limit: FavoriteTeamLimit) {
    super('Favorite team limit reached');
    this.name = 'FavoriteTeamLimitError';
  }
}

export interface AfterActionReportsState {
  isSignedIn: boolean;
  favorites: FavoriteTeam[];
  /** True once this session's favorites request has answered (or failed). */
  hasLoadedFavorites: boolean;
  /** One-time notes of leagues whose favorites were trimmed, not yet dismissed. */
  trimNotices: TrimNotice[];
  /** Dismisses a league's trim notice for good (on every device). */
  dismissTrimNotice: (league: League) => Promise<void>;
  reports: AfterActionReport[];
  unreadCount: number;
  alertPermission: AlertPermission;
  isFavorite: (triCode: string, league: League) => boolean;
  /**
   * Rejects after restoring the previous favorites when the save fails
   * (FavoriteTeamLimitError past the league's limit).
   */
  toggleFavorite: (triCode: string, league: League) => Promise<void>;
  /** Rejects after restoring the previous favorites when the save fails. */
  updateTeamCategory: (
    triCode: string,
    league: League,
    category: FavoriteCategory,
  ) => Promise<void>;
  /** False while the favorites API predates the primary flag. */
  canChoosePrimaryTeam: boolean;
  /**
   * Makes a favorite its league's only primary team, or clears its flag.
   * Rejects after restoring the previous favorites when the save fails.
   */
  setTeamPrimary: (
    triCode: string,
    league: League,
    isPrimary: boolean,
  ) => Promise<void>;
  /** Marks a report read; the caller navigates to the game. */
  markRead: (gameId: number) => void;
  markAllRead: () => void;
  enableAlerts: () => Promise<void>;
  /** Phone (Web Push) notifications for this device. */
  push: PushNotificationsState;
  /** Mutes/unmutes phone push for a favorite; inbox still lists the team. */
  setTeamPushMuted: (
    triCode: string,
    league: League,
    muted: boolean,
  ) => Promise<void>;
}

const AfterActionReportsContext = createContext<AfterActionReportsState | null>(
  null,
);

function isTeam(favorite: FavoriteTeam, triCode: string, league: League) {
  return favorite.league === league && favorite.triCode === triCode;
}

function withReadFlag(reports: AfterActionReport[], gameId: number) {
  return reports.map((report) =>
    report.gameId === gameId ? { ...report, read: true } : report,
  );
}

/**
 * Favorite teams and the After Action Report inbox for the signed-in user.
 * Reports are fetched on sign-in, every few minutes while the tab is open,
 * and when the tab regains focus. New unread reports raise a browser alert
 * once per browser when the user has granted permission; clicking it opens
 * the game's detail page.
 */
export function AfterActionReportsProvider({
  children,
}: {
  children: ReactNode;
}) {
  const { token } = useAuth();
  const [favorites, setFavorites] = useState<FavoriteTeam[]>([]);
  const [trimNotices, setTrimNotices] = useState<TrimNotice[]>([]);
  const [favoritesLoadedFor, setFavoritesLoadedFor] = useState<string | null>(
    null,
  );
  const [reports, setReports] = useState<AfterActionReport[]>([]);
  const [permission, setPermission] = useState<AlertPermission>(() =>
    alertPermission(),
  );
  const lastFetchRef = useRef(0);
  const previousTokenRef = useRef<string | null>(null);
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
      setFavorites([]);
      setTrimNotices([]);
      setReports([]);
      if (previous) storeRememberedAlerts(null);
      return;
    }

    let cancelled = false;
    fetchFavorites(token)
      .then((next) => {
        if (cancelled) return;
        setFavorites(next.favorites);
        setTrimNotices(next.trimNotices);
      })
      .catch((error) => console.error('Failed to load favorites:', error))
      .finally(() => {
        if (!cancelled) setFavoritesLoadedFor(token);
      });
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
      cancelled = true;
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

  const isFavorite = useCallback(
    (triCode: string, league: League) =>
      favorites.some((f) => isTeam(f, triCode, league)),
    [favorites],
  );

  const toggleFavorite = useCallback(
    async (triCode: string, league: League) => {
      if (!token) return;
      const wasFavorite = favorites.some((f) => isTeam(f, triCode, league));
      const previous = favorites;
      setFavorites(
        wasFavorite
          ? favorites.filter((f) => !isTeam(f, triCode, league))
          : [
              ...favorites,
              {
                league,
                triCode,
                since: new Date().toISOString(),
                pushMuted: false,
                tier: DEFAULT_FAN_TIER,
                label: null,
              },
            ],
      );
      try {
        const next = wasFavorite
          ? await removeFavorite(token, triCode, league)
          : await addFavorite(token, triCode, league);
        setFavorites(next);
        await refreshReports(token);
      } catch (error) {
        setFavorites(previous);
        if (error instanceof ApiError && error.status === 409) {
          throw new FavoriteTeamLimitError(
            readFavoriteTeamLimit(error.body, league),
          );
        }
        console.error('Failed to update favorite team:', error);
        throw error;
      }
    },
    [token, favorites, refreshReports],
  );

  const setTeamPushMuted = useCallback(
    async (triCode: string, league: League, muted: boolean) => {
      if (!token) return;
      await saveFavoritesWithRollback({
        previousFavorites: favorites,
        optimisticFavorites: favorites.map((f) =>
          isTeam(f, triCode, league) ? { ...f, pushMuted: muted } : f,
        ),
        save: () => setFavoritePushMuted(token, triCode, league, muted),
        showFavorites: setFavorites,
        failureDescription: 'update push mute',
      });
    },
    [token, favorites],
  );

  const updateTeamCategory = useCallback(
    async (triCode: string, league: League, category: FavoriteCategory) => {
      if (!token) return;
      await saveFavoritesWithRollback({
        previousFavorites: favorites,
        optimisticFavorites: favorites.map((f) =>
          isTeam(f, triCode, league) ? { ...f, ...category } : f,
        ),
        save: () =>
          updateFavoriteTeamCategory(token, triCode, league, category),
        showFavorites: setFavorites,
        failureDescription: 'update favorite team category',
      });
    },
    [token, favorites],
  );

  const setTeamPrimary = useCallback(
    async (triCode: string, league: League, isPrimary: boolean) => {
      if (!token) return;
      await saveFavoritesWithRollback({
        previousFavorites: favorites,
        optimisticFavorites: withPrimaryTeam(
          favorites,
          league,
          triCode,
          isPrimary,
        ),
        save: () =>
          isPrimary
            ? setPrimaryTeam(token, triCode, league)
            : clearPrimaryTeam(token, triCode, league),
        showFavorites: setFavorites,
        failureDescription: 'update primary team',
      });
    },
    [token, favorites],
  );

  const dismissTrimNotice = useCallback(
    async (league: League) => {
      if (!token) return;
      const previous = trimNotices;
      setTrimNotices(previous.filter((notice) => notice.league !== league));
      try {
        setTrimNotices(await dismissTrimNoticeRequest(token, league));
      } catch (error) {
        // A 404 means it was already dismissed, from another device.
        if (error instanceof ApiError && error.status === 404) return;
        console.error('Failed to dismiss trim notice:', error);
        setTrimNotices(previous);
        throw error;
      }
    },
    [token, trimNotices],
  );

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
      isSignedIn: token !== null,
      favorites,
      hasLoadedFavorites: token !== null && favoritesLoadedFor === token,
      trimNotices,
      dismissTrimNotice,
      reports,
      unreadCount: reports.filter((report) => !report.read).length,
      alertPermission: permission,
      isFavorite,
      toggleFavorite,
      updateTeamCategory,
      canChoosePrimaryTeam: supportsPrimaryTeam(favorites),
      setTeamPrimary,
      markRead,
      markAllRead,
      enableAlerts,
      push,
      setTeamPushMuted,
    }),
    [
      token,
      favorites,
      favoritesLoadedFor,
      trimNotices,
      dismissTrimNotice,
      reports,
      permission,
      isFavorite,
      toggleFavorite,
      updateTeamCategory,
      setTeamPrimary,
      markRead,
      markAllRead,
      enableAlerts,
      push,
      setTeamPushMuted,
    ],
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
