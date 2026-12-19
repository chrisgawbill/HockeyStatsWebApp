# matchup

**Owns:** the head-to-head page and game previews.

**Routes:** `/matchup?teamA=<away>&teamB=<home>[&game=<id>]`.

**Used by other code:** `MatchupPage` (`app/App.tsx` route only); links reach it
through `domain/gamePath.ts`.

**Uses:** `schedule` (games context) and `teams` (`ListOfTeamsContext`), both
named exceptions; `domain/scheduledGame`.

**Data:** none of its own; reads the loaded season games and league team list.

## Behavior notes

### Game previews on /matchup (PREVIEW-01)

A game that has not started previews on `/matchup?teamA=<away>&teamB=<home>&game=<id>`. `domain/gamePath.ts` (`isPreviewGame`, `getGamePath`, `getMatchupPreviewPath`) decides: future/pregame **and** the scheduled start still ahead goes to the matchup page (`MATCHUP_LEAGUE`, NHL only), anything else to the game page in the game's league (`getGamePagePath`, `/game/:gameId?gameLeague=<league>`; GAME-LINK-01); the start-time check keeps a season list loaded before puck drop from sending a started game back. Schedule day cards and calendar chips, the team page schedule strip and the Up next rows (home strip and My Hockey) all link through it, so every game card is clickable (the ticket button stops propagation). `/game/:gameId` is wrapped by `app/GamePreviewRedirect`, which redirects (history replace, route state kept) from the loaded season list, skipped when the link names another league than the list's; `GameDetailPage` repeats the check on its box score for games the list lacks. Both `<Navigate>`s are keyed on `location.key` because the season provider can replace a bare URL with its `?season=` copy right after the redirect fires. `matchup/utils/matchupGameContext.ts` parses `game=` and accepts it only for a season game between the two selected teams; changing a team drops it. The preview header shows away at home, date, arena and a puck-drop chip (`PuckDropStatus`) that a local timer (`hooks/useHasTimePassed`, no network) turns into a link to the game page at the scheduled start. The page reads only the loaded season games and league team list and never polls. Every matchup (preview or not) shows a `TeamDna` card per team (`MatchupTeamDna`, ranked from the league list, tinted with `domain/teamColor` `getTeamAccentColor`): side by side from 768px, one at a time behind a team switch (`SlidingToggle`, also swipeable) on phones; hidden while the list loads, on error, or with no season data. Order: series summary, Team DNA, form, played, upcoming. Shared pieces: `components/TeamDna` (optional `title` and `teamColor`; without a color it inherits `--color-primary`, which the team page sets) and `components/FormStrip`, each with its own CSS module; their pure helpers live in `domain/teamDna.ts`, `domain/teamForm.ts` and `domain/teamColor.ts` with structural input types, so `lib/` imports no feature types.
