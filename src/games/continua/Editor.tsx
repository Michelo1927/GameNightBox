import { useState } from 'react';
import CreatorPage from '../../hub/components/CreatorPage';
import YouTubeWait from '../../hub/components/YouTubeWait';
import { CheckLine, useYouTubeChecks } from '../../hub/components/YouTubeCheck';
import { useDraft } from '../../hub/draft';
import { youtubeId } from '../../hub/media';
import { usePlayer } from '../../hub/player';
import { ask } from '../../hub/ask';
import { MAX_LINE_WORDS, MAX_SONGS, MIN_LISTEN, MIN_SONGS, validateContinua, wordsOf, type ContinuaSet, type Verso } from './schema';
import { langField, newLangField, tr } from '../../hub/i18n';

const blankSong = (): Verso => ({ title: '', artist: '', youtube: '', stop: 0 });
export const blank = (): ContinuaSet => ({ title: '', ...newLangField(), songs: Array.from({ length: MIN_SONGS }, blankSong) });

const str = (v: unknown) => (typeof v === 'string' ? v : '');
/** Seconds with one decimal: the stop must be precise. */
const sec = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? Math.round(v * 10) / 10 : undefined);

export function normalize(d: unknown): ContinuaSet {
  const o = (d && typeof d === 'object' ? d : {}) as Partial<ContinuaSet>;
  return {
    title: str(o.title),
    description: str(o.description) || undefined,
    author: str(o.author) || undefined,
    ...langField(o),
    songs: (Array.isArray(o.songs) && o.songs.length ? o.songs.slice(0, MAX_SONGS) : blank().songs).map((s) => ({
      title: str(s?.title),
      artist: str(s?.artist),
      youtube: str(s?.youtube),
      start: sec(s?.start),
      stop: sec(s?.stop) ?? 0,
      answer: str(s?.answer) || undefined,
      year: typeof s?.year === 'number' ? Math.round(s.year) : undefined,
    })),
  };
}

export function clean(d: ContinuaSet): ContinuaSet {
  const n = normalize(d);
  return {
    title: n.title.trim(),
    ...(n.description?.trim() ? { description: n.description.trim() } : {}),
    ...(n.author?.trim() ? { author: n.author.trim() } : {}),
    ...langField(n),
    songs: n.songs
      .filter((s) => s.title.trim() || s.artist.trim() || s.youtube.trim())
      .map((s) => ({
        title: s.title.trim(),
        artist: s.artist.trim(),
        youtube: s.youtube.trim(),
        ...(s.start ? { start: s.start } : {}),
        stop: s.stop,
        ...(s.answer?.trim() ? { answer: s.answer.trim().replace(/\s+/g, ' ') } : {}),
        ...(s.year ? { year: s.year } : {}),
      })),
  };
}

const search = (s: Verso) => `https://www.youtube.com/results?search_query=${encodeURIComponent(`${s.title} ${s.artist} official audio`.trim())}`;
const clock = (t: number) => `${Math.floor(t / 60)}:${(t % 60).toFixed(1).padStart(4, '0')}`;

export default function Editor() {
  const { draft, update, reset, full } = useDraft<ContinuaSet>('continua', blank);
  const d = normalize(draft.data);
  const check = useYouTubeChecks(d.songs.map((s) => s.youtube));
  const p = usePlayer();
  // The song the hidden player is playing for the tuner.
  const [tuning, setTuning] = useState(-1);
  const set = (fn: (d: ContinuaSet) => ContinuaSet) => update((x) => fn(normalize(x)));
  const setSong = (i: number, patch: Partial<Verso>) => set((x) => ({ ...x, songs: x.songs.map((s, j) => (j === i ? { ...s, ...patch } : s)) }));
  const remove = async (i: number) => {
    const s = d.songs[i];
    if ((s.title || s.youtube) && !(await ask(tr(`Togliere "${s.title || `canzone ${i + 1}`}"?`, `Remove "${s.title || `song ${i + 1}`}"?`), tr('Togli', 'Remove')))) return;
    if (tuning === i) p.pause();
    set((x) => ({ ...x, songs: x.songs.filter((_, j) => j !== i) }));
  };
  const moveSong = (i: number, step: number) =>
    set((x) => {
      const songs = [...x.songs];
      [songs[i], songs[i + step]] = [songs[i + step], songs[i]];
      return { ...x, songs };
    });
  const seconds = (v: string) => (v === '' ? undefined : Math.max(0, Math.round(Number(v) * 10) / 10 || 0));

  /** Plays the song from a second (and, with `until`, stops there by itself), for this song's tuner. */
  const playSong = (i: number, from: number, until?: number) => {
    const id = youtubeId(d.songs[i].youtube.trim());
    if (!id || !p.ready) return;
    setTuning(i);
    p.playFrom(id, Math.max(0, from), until);
  };

  const ready = d.songs.filter((s) => {
    const c = check(s.youtube);
    return s.title.trim() && s.artist.trim() && s.stop - (s.start ?? 0) >= MIN_LISTEN && c && c !== 'loading' && !c.error;
  }).length;

  return (
    <CreatorPage
      game="continua"
      title={tr('Crea un Continua tu!', 'Create a Finish the Line!')}
      tip={tr(
        <>
          Per ogni canzone: titolo, artista e il <b>link YouTube</b> (meglio "Official Audio" o i canali "- Topic"). Poi trova il punto: premi{' '}
          <b>▶ Ascolta</b> e, appena prima del verso che le squadre dovranno cantare da sole, premi <b>🎯 Ferma qui</b>. Con <b>Parti da qui</b> scegli
          da dove parte la canzone (10-20 secondi prima va bene). <b>▶ Prova</b> fa sentire gli ultimi secondi fino allo stop. Il verso giusto è
          facoltativo: se lo scrivi compare sullo schermo dopo il controllo, altrimenti decide la canzone che riparte. Si salva tutto mentre scrivi.
        </>,
        <>
          For each song: title, artist and the <b>YouTube link</b> ("Official Audio" or "- Topic" channels are best). Then find the spot: press{' '}
          <b>▶ Listen</b> and, just before the line the teams will have to sing on their own, press <b>🎯 Stop here</b>. <b>Start here</b> picks where
          the song starts (10-20 seconds before is fine). <b>▶ Try</b> plays the last seconds up to the stop. The right line is optional: if you write it,
          it shows on screen after the check; otherwise the song starting again decides. Everything is saved as you type.
        </>,
      )}
      validation={validateContinua(clean(d))}
      progress={{ done: ready, total: Math.max(d.songs.length, MIN_SONGS), label: tr('canzoni pronte', 'songs ready') }}
      full={full}
      onReset={reset}
    >
      <div ref={p.host} className="yt-hidden" aria-hidden />
      <label className="cr-field">
        <span className="cr-label">{tr('Titolo', 'Title')}</span>
        <input value={d.title} onChange={(e) => set((x) => ({ ...x, title: e.target.value }))} placeholder={tr('Es. Ritornelli da stadio', 'E.g. Singalong choruses')} />
      </label>
      <label className="cr-field">
        <span className="cr-label">{tr('Descrizione (facoltativa)', 'Description (optional)')}</span>
        <input value={d.description ?? ''} onChange={(e) => set((x) => ({ ...x, description: e.target.value }))} />
      </label>
      <label className="cr-field">
        <span className="cr-label">{tr('Autore (facoltativo)', 'Author (optional)')}</span>
        <input value={d.author ?? ''} onChange={(e) => set((x) => ({ ...x, author: e.target.value }))} />
      </label>

      <h3 className="cr-section">🎤 {tr('Canzoni', 'Songs')} ({d.songs.length})</h3>
      <YouTubeWait state={p.state} retry={p.retry} />
      {d.songs.map((s, i) => {
        const id = youtubeId(s.youtube.trim());
        const on = tuning === i;
        const start = s.start ?? 0;
        const words = s.answer ? wordsOf(s.answer) : 0;
        return (
          <section key={i} className="cr-cat">
            <div className="cr-head">
              <h2>{i + 1}. {s.title || tr('Canzone', 'Song')}</h2>
              <div className="mu-edit-tools">
                <button className="btn ghost" disabled={i === 0} onClick={() => moveSong(i, -1)} title={tr('Sposta su', 'Move up')}>↑</button>
                <button className="btn ghost" disabled={i === d.songs.length - 1} onClick={() => moveSong(i, 1)} title={tr('Sposta giù', 'Move down')}>↓</button>
                <button className="btn ghost" onClick={() => remove(i)} title={tr('Togli', 'Remove')}>🗑</button>
              </div>
            </div>
            <div className="cr-row">
              <label>
                {tr('Titolo', 'Title')}
                <input value={s.title} onChange={(e) => setSong(i, { title: e.target.value })} />
              </label>
              <label>
                {tr('Artista', 'Artist')}
                <input value={s.artist} onChange={(e) => setSong(i, { artist: e.target.value })} />
              </label>
            </div>
            <div className="mu-link">
              <input value={s.youtube} onChange={(e) => setSong(i, { youtube: e.target.value })} placeholder={tr('Link YouTube', 'YouTube link')} inputMode="url" />
              <a className="btn ghost" href={search(s)} target="_blank" rel="noreferrer" title={tr('Cerca su YouTube', 'Search on YouTube')}>🔍</a>
            </div>
            {s.youtube.trim() && <CheckLine check={check(s.youtube)} />}
            <div className="cr-row">
              <label>
                {tr('Parte dal secondo', 'Starts at second')}
                <input type="number" min={0} step={0.1} inputMode="decimal" value={s.start ?? ''} onChange={(e) => setSong(i, { start: seconds(e.target.value) })} placeholder="0" />
              </label>
              <label>
                {tr('Si ferma al secondo', 'Stops at second')}
                <input type="number" min={0} step={0.1} inputMode="decimal" value={s.stop || ''} onChange={(e) => setSong(i, { stop: seconds(e.target.value) ?? 0 })} />
              </label>
            </div>
            {id && (
              <div className="co-tuner">
                <span className="co-time">{on ? clock(p.time) : '–:––'}</span>
                {on && p.playing ? (
                  <button className="btn" onClick={() => p.pause()}>⏸</button>
                ) : (
                  <button className="btn" onClick={() => playSong(i, on ? p.now() : start)} disabled={!p.ready}>▶ {tr('Ascolta', 'Listen')}</button>
                )}
                <button className="btn" disabled={!on} onClick={() => setSong(i, { start: Math.floor(p.now()) })}>⏮ {tr('Parti da qui', 'Start here')}</button>
                <button className="btn primary" disabled={!on} onClick={() => setSong(i, { stop: Math.round(p.now() * 10) / 10 })}>🎯 {tr('Ferma qui', 'Stop here')}</button>
                <button className="btn" disabled={!p.ready || !s.stop} onClick={() => playSong(i, Math.max(start, s.stop - 6), s.stop)}>▶ {tr('Prova lo stop', 'Try the stop')}</button>
                <button className="btn ghost" disabled={!p.ready || !s.stop} onClick={() => playSong(i, s.stop, s.stop + 10)} title={tr('Quello che le squadre dovranno cantare', 'What the teams will have to sing')}>
                  {tr('▶ Dopo lo stop', '▶ After the stop')}
                </button>
              </div>
            )}
            {on && p.error && <p className="cr-error">⚠️ {p.error}</p>}
            <label className="cr-field co-ed-line">
              <span className="cr-label">{tr('Il verso dopo lo stop (facoltativo, lo vedono tutti dopo il controllo)', 'The line after the stop (optional, everyone sees it after the check)')}</span>
              <input value={s.answer ?? ''} onChange={(e) => setSong(i, { answer: e.target.value })} placeholder={tr('Le 4-8 parole che vengono dopo', 'The 4-8 words that come next')} />
            </label>
            {words > MAX_LINE_WORDS && <p className="cr-error">⚠ {tr(`verso lungo: meglio al massimo ${MAX_LINE_WORDS} parole`, `long line: better at most ${MAX_LINE_WORDS} words`)}</p>}
          </section>
        );
      })}
      {d.songs.length < MAX_SONGS && (
        <button className="cr-add" onClick={() => set((x) => ({ ...x, songs: [...x.songs, blankSong()] }))}>＋ {tr('Aggiungi una canzone', 'Add a song')}</button>
      )}
    </CreatorPage>
  );
}
