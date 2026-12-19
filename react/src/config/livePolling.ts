/**
 * Live games are polled no more often than this. Matches the API's 5-minute
 * gamecenter cache, so a faster poll would only return the same data.
 */
export const LIVE_POLL_INTERVAL_MS = 5 * 60 * 1000;
