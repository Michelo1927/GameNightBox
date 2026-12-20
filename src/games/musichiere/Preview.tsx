import { CheckLine, useYouTubeChecks } from '../../hub/components/YouTubeCheck';
import type { Playlist } from './schema';
import { tr } from '../../hub/i18n';

/**
 * Checks every song's YouTube link and shows the real video title next to it, so wrong or made-up links
 * (Claude can't always know the exact video) can be fixed before playing.
 */
export default function Preview({ data, update }: { data: Playlist; update: (d: Playlist) => void }) {
  const songs = Array.isArray(data.songs) ? data.songs : [];
  const check = useYouTubeChecks(songs.map((s) => String(s?.youtube ?? '')));
  const bad = songs.filter((s) => {
    const c = check(String(s?.youtube ?? ''));
    return c && c !== 'loading' && c.error;
  }).length;

  const setLink = (i: number, youtube: string) => update({ ...data, songs: songs.map((s, j) => (j === i ? { ...s, youtube } : s)) });
  const remove = (i: number) => update({ ...data, songs: songs.filter((_, j) => j !== i) });

  return (
    <div className="mu-preview">
      <b>{data.title}</b>
      <p className="cr-hint">
        {tr(
          'Controlla che il video trovato sia la canzone giusta. Se un link non va, cerca la canzone su YouTube, copia il link e incollalo, oppure togli la canzone.',
          "Check that the video found is the right song. If a link doesn't work, search for the song on YouTube, copy the link and paste it, or remove the song.",
        )}
      </p>
      {bad > 0 && <p className="cr-error">{bad === 1 ? tr('1 link non funziona', "1 link doesn't work") : tr(`${bad} link non funzionano`, `${bad} links don't work`)}</p>}
      <ol>
        {songs.map((s, i) => (
          <li key={i}>
            <div>
              <b>{s?.title}</b> · {s?.artist}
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
