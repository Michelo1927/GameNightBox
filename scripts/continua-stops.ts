// Continua tu!: proposes "start" and "stop" for every song of content/continua/<slug>.json from timed lyrics (lrclib.net),
// so the music stops right before the first time the chorus line is sung. It only uses timestamps whose song has the
// same length as the YouTube video (otherwise the times would not match), and never prints or saves the words.
// Usage: npm run stops -- <slug>            (shows the proposals)
//        npm run stops -- <slug> --write    (also writes them in the file; songs without a match keep their seconds)
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { youtubeId } from '../src/hub/media';
import type { ContinuaSet } from '../src/games/continua/schema';

/** Seconds of song before the stop. */
const LEAD = 16;
/** The music stops this much before the line starts, so its first word isn't heard. */
const EARLY = 0.3;
/** Most seconds of difference between the video and the timed song. */
const MAX_DIFF = 2.5;

const args = process.argv.slice(2);
const write = args.includes('--write');
const slug = args.find((a) => !a.startsWith('--'))?.replace(/^continua\//, '');
if (!slug) {
  console.error('Uso: npm run stops -- <slug> [--write]');
  process.exit(1);
}
const file = join(import.meta.dirname, '..', 'content', 'continua', `${slug}.json`);
const data = JSON.parse(readFileSync(file, 'utf8')) as ContinuaSet;

const norm = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N} ]/gu, '').replace(/\s+/g, ' ').trim();
const words = (s: string) => s.trim().split(/\s+/).length;

async function videoLength(id: string) {
  const html = await (await fetch(`https://www.youtube.com/watch?v=${id}`, { headers: { 'Accept-Language': 'en' } })).text();
  return Number(html.match(/"lengthSeconds":"(\d+)"/)?.[1] ?? 0);
}

let found = 0;
for (const song of data.songs) {
  const id = youtubeId(song.youtube);
  const name = `${song.title} (${song.artist})`;
  try {
    const length = id ? await videoLength(id) : 0;
    if (!length) {
      console.log(`✗ ${name}: non trovo la durata del video`);
      continue;
    }
    const artist = song.artist.split(/\s+(?:ft\.|feat\.?|featuring|&|,|x)\s+/i)[0];
    const url = `https://lrclib.net/api/search?track_name=${encodeURIComponent(song.title)}&artist_name=${encodeURIComponent(artist)}`;
    const list = (await (await fetch(url, { headers: { 'User-Agent': 'party-game-stops-script' } })).json()) as {
      duration: number;
      syncedLyrics?: string | null;
    }[];
    const timed = list.filter((e) => e.syncedLyrics).sort((a, b) => Math.abs(a.duration - length) - Math.abs(b.duration - length))[0];
    if (!timed || Math.abs(timed.duration - length) > MAX_DIFF) {
      console.log(`✗ ${name}: nessun testo con i tempi della stessa durata del video (${length}s): i secondi vanno messi a mano`);
      continue;
    }
    const lines = timed
      .syncedLyrics!.split('\n')
      .map((l) => l.match(/^\[(\d+):(\d+(?:\.\d+)?)\]\s*(.*)$/))
      .filter((m): m is RegExpMatchArray => !!m && !!m[3].trim())
      .map((m) => ({ t: Number(m[1]) * 60 + Number(m[2]), key: norm(m[3]), n: words(m[3]) }));
    const count = new Map<string, number>();
    for (const l of lines) count.set(l.key, (count.get(l.key) ?? 0) + 1);
    // The chorus: the most repeated line of 4-10 words (not in the first 20 seconds); the first time it's sung.
    const pick = lines
      .filter((l) => l.n >= 4 && l.n <= 10 && l.t >= 20)
      .sort((a, b) => count.get(b.key)! - count.get(a.key)! || a.t - b.t)[0];
    if (!pick) {
      console.log(`✗ ${name}: nessun verso adatto nei tempi del testo`);
      continue;
    }
    const at = lines.find((l) => l.key === pick.key)!;
    const stop = Math.round((at.t - EARLY) * 10) / 10;
    const start = Math.max(0, Math.round(at.t - LEAD));
    console.log(`✓ ${name}: start ${start}, stop ${stop} (verso di ${at.n} parole, ripetuto ${count.get(pick.key)} volte; era ${song.start ?? 0} → ${song.stop})`);
    found++;
    if (write) Object.assign(song, { start, stop });
  } catch (e) {
    console.log(`✗ ${name}: ${(e as Error).message}`);
  }
}

if (write && found) {
  writeFileSync(file, JSON.stringify(data, null, 2) + '\n', 'utf8');
  console.log(`\nScritti i secondi di ${found} canzoni in content/continua/${slug}.json`);
} else console.log(`\n${found} di ${data.songs.length} canzoni con i secondi trovati${write ? '' : ' (aggiungi --write per salvarli)'}`);
