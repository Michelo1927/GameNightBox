import { gameKey } from '../../hub/content';
import { newTeam, type Team } from '../../hub/teams';
import { loadSaved, useSaved } from '../../hub/useSaved';

export type Mark = 'right' | 'wrong' | 'skip';

/** One song played: by whom and how it went ('skip' = the video wouldn't play and no spare song was left). */
export interface Result {
  team: string;
  song: number;
  mark: Mark;
}

/**
 * Teams take turns, one song each: turn 0 to the first team, turn 1 to the second… The songs go in the content's
 * order (song k on turn k), so each team gets every n-th song; the ones left over are spares for a video that won't play.
 */
export interface CGame {
  teams: Team[];
  started: boolean;
  /** Songs for each team. */
  perTeam: number;
  /** "Riascolta" for each team in the whole game: the last seconds before the stop, again. */
  jolly: number;
  /** The songs played, in order: its length is the turn being played. */
  results: Result[];
  /** Turn → spare song that replaced the one that wouldn't play. */
  swap: Record<number, number>;
  /** "Riascolta" used, by team id. */
  used: Record<string, number>;
  over: boolean;
}

export const PER_TEAM = [3, 4, 5, 6, 8, 10, 12, 15];
export const JOLLY = [0, 1, 2, 3];
/** Seconds that "Riascolta" goes back from the stop. */
export const REPLAY_SECONDS = 8;
/** Seconds the song goes on after the stop, to hear how the line went. */
export const REVEAL_SECONDS = 12;

export const newGame = (teams: Team[] = [newTeam(0), newTeam(1)], opts: Partial<CGame> = {}): CGame => ({
  started: false,
  perTeam: 5,
  jolly: 1,
  results: [],
  swap: {},
  used: {},
  over: false,
  ...opts,
  teams,
});

/** The same game from the start: teams and options stay, points go back to zero. */
export const restart = (g: CGame): CGame => newGame(g.teams.map((t) => ({ ...t, adjust: 0 })), { perTeam: g.perTeam, jolly: g.jolly });

/** Songs each team really plays: as many as asked, if the content has enough for every team. */
export const perTeamOf = (g: CGame, total: number) => Math.min(g.perTeam, Math.floor(total / Math.max(1, g.teams.length)));
export const turnsOf = (g: CGame, total: number) => perTeamOf(g, total) * g.teams.length;
export const teamOf = (g: CGame, turn: number): Team | undefined => g.teams[turn % Math.max(1, g.teams.length)];
export const songOf = (g: CGame, turn: number) => g.swap[turn] ?? turn;

/** The first song nobody has played or will play, to replace one that won't start (-1: none left). */
export function spareSong(g: CGame, total: number): number {
  const taken = new Set([...Array.from({ length: turnsOf(g, total) }, (_, t) => t), ...Object.values(g.swap)]);
  for (let s = turnsOf(g, total); s < total; s++) if (!taken.has(s)) return s;
  return -1;
}

export const jollyLeft = (g: CGame, t: Team) => Math.max(0, g.jolly - (g.used[t.id] ?? 0));

/** 1 point for every line right. */
export const scoreOf = (g: CGame, t: Team) => g.results.filter((r) => r.team === t.id && r.mark === 'right').length + t.adjust;

export function useContinua(slug: string, total: number) {
  const key = gameKey('continua', slug);
  const { state, setState, undo, canUndo } = useSaved<CGame>(key, () => {
    const g = loadSaved<CGame>(key) ?? newGame();
    // A game saved with songs that no longer exist starts again.
    const songs = [...g.results.map((r) => r.song), ...Object.values(g.swap ?? {})];
    return songs.some((s) => s >= total) ? newGame(g.teams, { perTeam: g.perTeam, jolly: g.jolly }) : { ...newGame(g.teams), ...g };
  });
  return { game: state, setGame: setState, undo, canUndo };
}
