import { useEffect, useMemo, useState } from 'react';

import {
  GetGameDetails,
  GetGameLanding,
} from '@/features/game-detail/api/gameDetailApi';
import {
  GameDetailBoxscore,
  GameLanding,
} from '@/features/game-detail/types/gameDetail';
import { LIVE_POLL_INTERVAL_MS } from '@/config/livePolling';
import { mapGameStateToStatus } from '@/features/game-detail/utils/gameDetailHelper';
import { League } from '@/config/league';

/**
 * Fetches a game's boxscore and landing payloads together. Other leagues have
 * no landing payload (scoring summary, three stars), so they get null.
 */
function fetchGameDetail(gameId: string, league: League) {
  return Promise.all([
    GetGameDetails(Number(gameId), league),
    league === 'nhl' ? GetGameLanding(Number(gameId)) : null,
  ]);
}

/**
 * Loads one game's boxscore and landing data and derives its status
 * (preview, live, or final). Live games only are refreshed on a single
 * interval so the page updates in place; the interval is never scheduled for
 * preview/final games and is cleared on unmount or when the game leaves the
 * live state. A failed poll keeps the last good data rather than surfacing an
 * error.
 */
export function useGameDetail(
  gameId: string | undefined,
  league: League = 'nhl',
) {
  const [boxscore, setBoxscore] = useState<GameDetailBoxscore | null>(null);
  const [landing, setLanding] = useState<GameLanding | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    if (!gameId) return;
    setLoading(true);
    setError(false);
    fetchGameDetail(gameId, league)
      .then(([boxscoreData, landingData]) => {
        setBoxscore(boxscoreData);
        setLanding(landingData);
      })
      .catch(() => setError(true))
      .finally(() => setLoading(false));
  }, [gameId, league]);

  const status = useMemo(
    () => mapGameStateToStatus(boxscore?.gameState),
    [boxscore?.gameState],
  );

  useEffect(() => {
    if (!gameId || status !== 'live') return;
    const intervalId = window.setInterval(() => {
      fetchGameDetail(gameId, league)
        .then(([boxscoreData, landingData]) => {
          setBoxscore(boxscoreData);
          setLanding(landingData);
        })
        .catch(() => {
          // Transient poll failure: keep the last good data and retry on the next tick.
        });
    }, LIVE_POLL_INTERVAL_MS);
    return () => window.clearInterval(intervalId);
  }, [gameId, league, status]);

  return { boxscore, landing, loading, error, status };
}
