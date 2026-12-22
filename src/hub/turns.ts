// Games played one team at a time (Passaparola, Sbagliato!, In ritardo!, Musichiere "a turno"): `current` is the index in
// teams of the team playing, so it has to follow that team when teams are added, removed or moved in the setup.
import type { Team } from './teams';

export interface TurnGame {
  teams: Team[];
  started: boolean;
  current: number;
  phase: string;
  over: boolean;
}

/** Tells whether a team has nothing left to play. */
type Done = (teamId: string) => boolean;

/** Where one go each is the whole game: the next team to play, the first one that hasn't played yet; -1 when none is left. */
export const nextTurn = (g: TurnGame, done: Done) => g.teams.findIndex((t, i) => i !== g.current && !done(t.id));

/** Which go this is, for "2 di 3": the teams that have played, plus the one playing. */
export const turnNumber = (g: TurnGame, done: Done) => g.teams.filter((t, i) => i === g.current || done(t.id)).length;

/**
 * Changes the teams of a game. The turn stays with the team playing; if it is gone, it goes to the next one with something
 * left to play (from the `first` phase of a turn), or the game ends. A team added to a finished game can still play.
 */
export function changeTeams<G extends TurnGame>(g: G, teams: Team[], done: Done, first: G['phase']): G {
  // Not started yet: the first of the list plays first (the wheel that draws the order also comes through here).
  if (!g.started) return { ...g, teams, current: 0 };
  if (g.over) {
    const added = teams.findIndex((t) => !g.teams.some((o) => o.id === t.id));
    if (added >= 0) return { ...g, teams, current: added, phase: first, over: false };
  }
  const playing = teams.findIndex((t) => t.id === g.teams[g.current]?.id);
  if (playing >= 0) return { ...g, teams, current: playing };
  // Going round from the place of the team that left: how many of those before it are still here.
  const from = g.teams.slice(0, g.current).filter((o) => teams.some((t) => t.id === o.id)).length;
  for (let k = 0; k < teams.length; k++) {
    const i = (from + k) % teams.length;
    if (!done(teams[i].id)) return { ...g, teams, current: i, phase: first, over: false };
  }
  return { ...g, teams, current: 0, over: true };
}

/** A saved game whose turn is on a team that is not there any more (saved before `changeTeams`): the turn moves on. */
export const fixTurn = <G extends TurnGame>(g: G, done: Done, first: G['phase']): G =>
  g.teams[g.current] ? g : changeTeams(g, g.teams, done, first);
