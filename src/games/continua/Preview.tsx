import { CheckLine, useYouTubeChecks } from '../../hub/components/YouTubeCheck';
import type { ContinuaSet } from './schema';
import { tr } from '../../hub/i18n';

const s1 = (n: unknown) => (typeof n === 'number' ? `${Math.floor(n / 60)}:${String(Math.floor(n % 60)).padStart(2, '0')}` : '?');

/**
 * Checks every song's YouTube link and shows the real video title next to it. The seconds of the stop written by an
 * AI are a guess (it can't listen): the page says to check them in the editor, where "Ferma qui" sets them by ear.
 */
export default function Preview({ data, update }: { data: ContinuaSet; update: (d: ContinuaSet) => void }) {
  const songs = Array.isArray(data.songs) ? data.songs : [];
  const check = useYouTubeChecks(songs.map((s) => String(s?.youtube ?? '')));
  const bad = songs.filter((s) => {
    const c = check(String(s?.youtube ?? ''));
    return c && c !== 'loading' && c.error;
  }).length;

  const setLink = (i: number, youtube: string) => update({ ...data, songs: songs.map((s, j) => (j === i ? { ...s, youtube } : s)) });
  const remove = (i: number) => update({ ...data, songs: songs.filter((_, j) => j !== i) });

  return (
    <div className="co-preview">
      <b>{data.title}</b>
      <p className="cr-hint">
        {tr(
          "Controlla che il video trovato sia la canzone giusta. I secondi in cui si ferma la musica l'IA li ha stimati senza ascoltare: premi Modifica e sistemali con 🎯 Ferma qui (bastano pochi secondi a canzone).",
          "Check that the video found is the right song. The AI guessed the seconds where the music stops without listening: press Edit and fix them with 🎯 Stop here (a few seconds per song).",
        )}
      </p>
      {bad > 0 && <p className="cr-error">{bad === 1 ? tr('1 link non funziona', "1 link doesn't work") : tr(`${bad} link non funzionano`, `${bad} links don't work`)}</p>}
      <ol>
        {songs.map((s, i) => (
          <li key={i}>
            <div>
              <b>{s?.title}</b> · {s?.artist} <span className="muted">· {s1(s?.start ?? 0)} → ⏹ {s1(s?.stop)}</span>
            </div>
            <div className="mu-link">
              <input value={String(s?.youtube ?? '')} onChange={(e) => setLink(i, e.target.value)} placeholder={tr('Link YouTube', 'YouTube link')} />
              <button className="btn ghost" onClick={() => remove(i)} title={tr('Togli questa canzone', 'Remove this song')}>🗑</button>
            </div>
            <CheckLine check={check(String(s?.youtube ?? ''))} />
          </li>
        ))}
      </ol>
    </div>
  );
}
