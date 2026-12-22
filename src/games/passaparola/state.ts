import { gameKey } from '../../hub/content';
import { newTeam, type Team } from '../../hub/teams';
import { changeTeams, fixTurn } from '../../hub/turns';
import { useSaved } from '../../hub/useSaved';

export type Mark = 'right' | 'wrong';

/** One team's go at its wheel. */
export interface Run {
  ruota: number;
  marks: Record<string, Mark>;
  /** Milliseconds left (saved when the clock stops, not while it runs). */
  timeLeft: number;
  /** Index in the wheel's letters of the letter on screen. */
  pos: number;
  /** The team's go is over, whatever the host corrects on its wheel later (missing in older saves). */
  done?: boolean;
}

/**
 * intro: waiting for "Via!"; play: definition on screen, clock running; revealed: answer shown, clock stopped;
 * wrong: answer shown after a mistake; teamDone: the team's go is over.
 */
export type Phase = 'intro' | 'play' | 'revealed' | 'wrong' | 'teamDone';

export interface PGame {
  teams: Team[];
  started: boolean;
  seconds: number;
  /** Index in teams of the team playing. */
  current: number;
  phase: Phase;
  runs: Record<string, Run>;
  over: boolean;
}

export const SECONDS = [90, 120, 150, 180, 240, 300];

export const newGame = (teams: Team[] = [newTeam(0), newTeam(1)], seconds = 150): PGame => ({
  teams,
  started: false,
  seconds,
  current: 0,
  phase: 'intro',
  runs: {},
  over: false,
});

/** The same game from the start: teams and options stay, points go back to zero. */
export const restart = (g: PGame): PGame => newGame(g.teams.map((t) => ({ ...t, adjust: 0 })), g.seconds);

export const rights = (run?: Run) => (run ? Object.values(run.marks).filter((m) => m === 'right').length : 0);
export const wrongs = (run?: Run) => (run ? Object.values(run.marks).filter((m) => m === 'wrong').length : 0);

/** Next letter without a mark after `from` (going round the wheel); -1 when all are marked. */
export function nextOpen(letters: string[], run: Run, from: number, skipFrom = true): number {
  for (let k = skipFrom ? 1 : 0; k <= letters.length; k++) {
    const i = (from + k) % letters.length;
    if (!run.marks[letters[i]]) return i;
  }
  return -1;
}

/** Whether the team's go is over: time up or no letter left. */
export const played = (g: PGame, letters: string[]) => (id: string) => {
  const r = g.runs[id];
  return !!r && (!!r.done || r.timeLeft <= 0 || nextOpen(letters, r, r.pos, false) < 0);
};
export const withTeams = (g: PGame, teams: Team[], letters: string[]) => changeTeams(g, teams, played(g, letters), 'intro');

/** Gives each team one of the `wheels` (in team order, keeping the ones already assigned). */
export function withRuns(g: PGame, wheels: number): PGame {
  const runs = { ...g.runs };
  let used = new Set(Object.values(runs).map((r) => r.ruota));
  // Not enough new ones: those of the teams that left can be used again.
  if (used.size + g.teams.filter((t) => !runs[t.id]).length > wheels) used = new Set(g.teams.flatMap((t) => runs[t.id]?.ruota ?? []));
  let next = 0;
  for (const t of g.teams) {
    if (runs[t.id]) continue;
    while (used.has(next)) next++;
    runs[t.id] = { ruota: next, marks: {}, timeLeft: g.seconds * 1000, pos: 0 };
    used.add(next);
  }
  return { ...g, runs };
}

export function usePassaparola(slug: string, letters: string[]) {
  const { state, setState, undo, canUndo } = useSaved<PGame>(gameKey('passaparola', slug), () => {
    try {
      const raw = localStorage.getItem(gameKey('passaparola', slug));
      if (raw) {
        const g = JSON.parse(raw) as PGame;
        return fixTurn(g, played(g, letters), 'intro');
      }
    } catch {
      /* new game */
    }
    return newGame();
  });
  return { game: state, setGame: setState, undo, canUndo };
}
