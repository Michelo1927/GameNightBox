import { useEffect, useMemo, useRef, useState } from 'react';
import type { Loaded } from '../../hub/content';
import { useKeys } from '../../hub/keys';
import { useQuietMusic } from '../../hub/music';
import { youtubeId } from '../../hub/media';
import { go } from '../../hub/nav';
import { usePlayer } from '../../hub/player';
import { sounds } from '../../hub/sounds';
import AnimatedNumber from '../../hub/components/AnimatedNumber';
import { fill } from '../../hub/components/Bar';
import PlayHeader from '../../hub/components/PlayHeader';
import Ranking from '../../hub/components/Ranking';
import YouTubeWait from '../../hub/components/YouTubeWait';
import type { ContinuaSet } from './schema';
import { jollyLeft, perTeamOf, REPLAY_SECONDS, REVEAL_SECONDS, scoreOf, songOf, spareSong, teamOf, turnsOf, useContinua, type Mark } from './state';
import { KEY, tr } from '../../hub/i18n';

/**
 * ready: the song is loaded, waiting for "Via"; listen: the song plays up to the stop; sing: the music stopped, the team
 * sings on its own; reveal: the song goes on, to hear if it was right; shown: judged, the turn is over.
 * Not saved: a page reloaded in the middle of a song starts that song again.
 */
type Phase = 'ready' | 'listen' | 'sing' | 'reveal' | 'shown';

/** Water drops flying over the screen when a line is wrong: the spray of the microphone. */
function Splash() {
  const drops = useMemo(
    () =>
      Array.from({ length: 28 }, () => ({
        x: Math.random() * 100,
        y: Math.random() * 100,
        s: 0.6 + Math.random() * 1.6,
        d: Math.random() * 0.35,
      })),
    [],
  );
  return (
    <div className="co-splash" aria-hidden>
      {drops.map((p, i) => (
        <span key={i} style={{ left: `${p.x}%`, top: `${p.y}%`, ['--s' as string]: p.s, animationDelay: `${p.d}s` }} />
      ))}
      <b>{tr('SPLASH!', 'SPLASH!')}</b>
    </div>
  );
}

/** The words still to sing, as blanks as long as each word (only when the content has the line written). */
function Blanks({ line }: { line: string }) {
  return (
    <div className="co-blanks">
      {line
        .trim()
        .split(/\s+/)
        .map((w, i) => (
          <span key={i} style={{ width: `${Math.min(8, 0.9 + w.length * 0.55)}em` }} />
        ))}
    </div>
  );
}

export default function Play({ loaded }: { loaded: Loaded<ContinuaSet> }) {
  const { slug, data } = loaded;
  const total = data.songs.length;
  const { game, setGame, undo, canUndo } = useContinua(slug, total);
  const [phase, setPhase] = useState<Phase>('ready');
  const [ranking, setRanking] = useState<null | 'normal' | 'celebrate'>(null);
  const [splash, setSplash] = useState(0);
  const p = usePlayer();
  useQuietMusic(); // the songs are the music here

  const turns = turnsOf(game, total);
  const each = perTeamOf(game, total);
  const turn = game.results.length;
  const last = game.results[turn - 1];
  // Once judged, the turn has moved on: the screen still shows the song just played.
  const shown = phase === 'shown' && !!last;
  const team = shown ? game.teams.find((t) => t.id === last.team) : teamOf(game, turn);
  const song = shown ? data.songs[last.song] : turn < turns ? data.songs[songOf(game, turn)] : undefined;
  const vid = song ? (youtubeId(song.youtube) ?? '') : '';
  const start = song?.start ?? 0;
  const stop = song?.stop ?? 0;
  const mark: Mark | undefined = shown ? last.mark : undefined;
  const active = !game.over && !!song && !!team;

  // The song of the turn is loaded (paused) as soon as the turn starts.
  const cued = useRef('');
  useEffect(() => {
    if (!p.ready || phase !== 'ready' || !song || game.over) return;
    const key = `${turn}:${vid}`;
    if (cued.current === key) return;
    cued.current = key;
    p.cue(vid, start);
  }, [p, phase, song, turn, vid, start, game.over]);

  const listen = () => {
    if (!song || !p.ready) return;
    setGame((g) => ({ ...g, started: true }));
    setPhase('listen');
    p.playFrom(vid, start, stop, () => {
      sounds.tick();
      setPhase('sing');
    });
  };
  /** "Riascolta": the last seconds before the stop again, one of the team's jolly. */
  const replay = () => {
    if (!team || !song || jollyLeft(game, team) <= 0 || p.playing) return;
    setGame((g) => ({ ...g, used: { ...g.used, [team.id]: (g.used[team.id] ?? 0) + 1 } }));
    p.playFrom(vid, Math.max(start, stop - REPLAY_SECONDS), stop);
  };
  /** The song goes on from the stop: everyone hears how the line goes. */
  const check = () => {
    sounds.reveal();
    setPhase('reveal');
    p.playFrom(vid, stop, stop + REVEAL_SECONDS);
  };
  const judge = (ok: boolean) => {
    if (!team || !song) return;
    const heard = phase === 'reveal';
    setGame((g) => ({ ...g, started: true, results: [...g.results, { team: team.id, song: songOf(g, g.results.length), mark: ok ? 'right' : 'wrong' }] }));
    setPhase('shown');
    if (ok) sounds.right();
    else {
      sounds.wrong();
      setSplash((n) => n + 1);
    }
    // Judged without listening: the line is heard all the same.
    if (!heard) p.playFrom(vid, stop, stop + REVEAL_SECONDS);
  };
  const next = () => {
    p.pause();
    if (game.results.length >= turns) {
      setGame((g) => ({ ...g, over: true }));
      setRanking('celebrate');
    }
    setPhase('ready');
  };
  /** The video won't play: a spare song takes its place (or, with none left, the turn is lost without a point). */
  const skip = () => {
    p.pause();
    const spare = spareSong(game, total);
    if (spare >= 0) setGame((g) => ({ ...g, swap: { ...g.swap, [g.results.length]: spare } }));
    else if (team) {
      setGame((g) => ({ ...g, results: [...g.results, { team: team.id, song: songOf(g, g.results.length), mark: 'skip' }] }));
      if (game.results.length + 1 >= turns) {
        setGame((g) => ({ ...g, over: true }));
        setRanking('celebrate');
      }
    }
    setPhase('ready');
  };
  const toggleMusic = () => (p.playing ? p.pause() : p.play());
  const safeUndo = () => {
    p.pause();
    setPhase('ready');
    undo();
  };

  useKeys({
    Enter: game.over
      ? () => setRanking('celebrate')
      : active && (phase === 'ready' ? listen : phase === 'sing' ? check : phase === 'reveal' ? () => judge(true) : phase === 'shown' ? next : undefined),
    ' ': active && (phase === 'ready' ? listen : phase === 'reveal' || phase === 'shown' ? toggleMusic : undefined),
    x: active && (phase === 'sing' || phase === 'reveal') && (() => judge(false)),
    r: active && (phase === 'sing' ? replay : phase === 'listen' ? listen : undefined),
  });

  const scores = game.teams.map((t) => ({ ...t, score: scoreOf(game, t) }));
  const listened = phase === 'listen' && stop > start ? Math.min(1, Math.max(0, (p.time - start) / (stop - start))) : phase === 'ready' ? 0 : 1;
  const nextTeam = teamOf(game, turn);
  const nextLabel =
    game.results.length >= turns ? tr('🏆 Classifica finale', '🏆 Final scores') : tr(`Tocca a ${nextTeam?.name ?? ''}`, `Over to ${nextTeam?.name ?? ''}`);
  const left = team ? jollyLeft(game, team) : 0;
  // The round of the song on screen (once judged, the turn has already moved on).
  const round = Math.min(Math.floor((shown ? turn - 1 : turn) / Math.max(1, game.teams.length)) + 1, each);

  return (
    <div className="board-page co-page">
      <PlayHeader
        title={data.title}
        undo={safeUndo}
        canUndo={canUndo}
        onRanking={() => setRanking(game.over ? 'celebrate' : 'normal')}
        onSetup={() => go(`/continua/${slug}/setup`)}
      >
        {!game.over && turns > 0 && (
          <span className="pill" key={round}>
            {tr(`Giro ${round} di ${each}`, `Round ${round} of ${each}`)}
          </span>
        )}
      </PlayHeader>
      <div ref={p.host} className="yt-hidden" aria-hidden />

      <div className="game-stage">
        {game.over ? (
          <button className="btn primary big" onClick={() => setRanking('celebrate')}>🏆 {tr('Classifica finale', 'Final scores')} <kbd>{KEY.enter}</kbd></button>
        ) : !song || !team ? null : (
          <div className={`co-stage co-${phase}`} style={{ ['--team' as string]: team.color }}>
            <div className="buzzed" key={`${turn}${phase === 'shown'}`} style={{ background: team.color }}>
              🎤 {team.name}
            </div>
            <div className="co-song">
              <div className="co-title">{song.title}</div>
              <div className="co-artist">
                {song.artist}
                {song.year ? ` · ${song.year}` : ''}
              </div>
            </div>

            {phase === 'ready' || phase === 'listen' ? (
              <>
                <div className={`co-eq ${p.playing ? 'on' : ''}`} aria-hidden>
                  {Array.from({ length: 9 }, (_, i) => (
                    <span key={i} style={{ animationDelay: `${(i * 0.13) % 0.7}s` }} />
                  ))}
                </div>
                <div className="co-bar">
                  <div style={fill(listened)} />
                </div>
                <p className="co-hint">
                  {phase === 'ready'
                    ? tr('Cantate insieme alla canzone: quando la musica si ferma, continuate voi!', 'Sing along with the song: when the music stops, you carry on!')
                    : tr('Cantate! La musica sta per fermarsi…', 'Sing! The music is about to stop…')}
                </p>
              </>
            ) : phase === 'sing' ? (
              <>
                <div className="co-go" key={`go${turn}`}>{tr('Continua tu!', 'Finish the line!')}</div>
                {song.answer?.trim() ? (
                  <>
                    <Blanks line={song.answer} />
                    <p className="co-hint">{tr(`${song.answer.trim().split(/\s+/).length} parole`, `${song.answer.trim().split(/\s+/).length} words`)}</p>
                  </>
                ) : (
                  <p className="co-hint">{tr('Cantate il pezzo che viene dopo, senza musica.', 'Sing what comes next, without the music.')}</p>
                )}
                {p.playing && <p className="co-hint">🔁 {tr('Riascoltate…', 'Listen again…')}</p>}
              </>
            ) : (
              <>
                {mark && (
                  <div className={`co-verdict ${mark}`} key={`v${turn}`}>
                    {mark === 'right' ? tr('✓ Giusto!', '✓ Right!') : mark === 'wrong' ? tr('💦 Sbagliato!', '💦 Wrong!') : tr('Saltata', 'Skipped')}
                  </div>
                )}
                {song.answer?.trim() ? (
                  <div className="co-line" key={`l${turn}`}>
                    {song.answer
                      .trim()
                      .split(/\s+/)
                      .map((w, i) => (
                        <span key={i} style={{ animationDelay: `${i * 0.12}s` }}>
                          {w}
                        </span>
                      ))}
                  </div>
                ) : (
                  !mark && <p className="co-hint">🎧 {tr('Ascoltate come continua…', 'Listen to how it goes on…')}</p>
                )}
              </>
            )}

            {p.error && (phase === 'ready' || phase === 'listen') && (
              <p className="cr-error">
                {tr(
                  <>⚠️ Questo video non parte: {p.error}. Premi <b>Salta</b>: la squadra canta un'altra canzone.</>,
                  <>⚠️ This video won't start: {p.error}. Press <b>Skip</b>: the team sings another song.</>,
                )}
              </p>
            )}
            <YouTubeWait state={p.state} retry={p.retry} />
          </div>
        )}

        {active && (
          <div className="host-bar">
            {phase === 'ready' ? (
              <button className="btn primary" onClick={listen} disabled={!p.ready}>▶ {tr('Via', 'Go')} <kbd>{KEY.enter}</kbd></button>
            ) : phase === 'listen' ? (
              <button className="btn" onClick={listen}>↺ {tr('Da capo', 'From the start')} <kbd>R</kbd></button>
            ) : phase === 'sing' ? (
              <>
                <button className="btn primary" onClick={check}>🎧 {tr('Ascolta come continua', 'Hear how it goes on')} <kbd>{KEY.enter}</kbd></button>
                {game.jolly > 0 && (
                  <button className="btn" onClick={replay} disabled={left <= 0 || p.playing}>
                    🔁 {tr('Riascolta', 'Replay')} ({left}) <kbd>R</kbd>
                  </button>
                )}
                <button className="btn ko" onClick={() => judge(false)}>✗ {tr('Sbagliato', 'Wrong')} <kbd>X</kbd></button>
              </>
            ) : phase === 'reveal' ? (
              <>
                <button className="btn ok" onClick={() => judge(true)}>✓ {tr('Giusto', 'Right')} <kbd>{KEY.enter}</kbd></button>
                <button className="btn ko" onClick={() => judge(false)}>✗ {tr('Sbagliato', 'Wrong')} <kbd>X</kbd></button>
                <button className="btn" onClick={toggleMusic}>{p.playing ? tr('⏸ Ferma la musica', '⏸ Stop the music') : tr('▶ Ascolta', '▶ Listen')} <kbd>{KEY.space}</kbd></button>
              </>
            ) : (
              <>
                <button className="btn" onClick={toggleMusic}>{p.playing ? tr('⏸ Ferma la musica', '⏸ Stop the music') : tr('▶ Ascolta', '▶ Listen')} <kbd>{KEY.space}</kbd></button>
                <button className="btn primary" onClick={next}>{nextLabel} <kbd>{KEY.enter}</kbd></button>
              </>
            )}
            {p.error && (phase === 'ready' || phase === 'listen') && (
              <button className="btn ghost" onClick={skip}>⏭ {tr('Salta', 'Skip')}</button>
            )}
          </div>
        )}
        {active && (phase === 'sing' || phase === 'reveal') && (
          <p className="muted co-help">
            {phase === 'sing'
              ? tr(
                  'Quando la squadra ha cantato, fate ripartire la canzone per sentire se era giusto. Se non canta niente: Sbagliato.',
                  "When the team has sung, start the song again to hear if it was right. If they sing nothing: Wrong.",
                )
              : tr('Le parole erano quelle giuste?', 'Were those the right words?')}
          </p>
        )}

        <div className="team-strip">
          {game.teams.map((t) => (
            <div key={t.id} className={`team-chip ${t.id === team?.id && !game.over ? 'on' : ''}`} style={{ borderLeftColor: t.color }}>
              {t.name}
              {game.jolly > 0 && <small className="muted">{'🔁'.repeat(jollyLeft(game, t)) || '–'}</small>}
              <span className="score"><AnimatedNumber value={scoreOf(game, t)} /></span>
            </div>
          ))}
        </div>
      </div>

      {splash > 0 && <Splash key={splash} />}
      {ranking && <Ranking teams={scores} celebrate={ranking === 'celebrate'} onClose={() => setRanking(null)} />}
    </div>
  );
}
