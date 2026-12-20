// Continua tu! format: content/continua/<slug>.json. Shared by the app and scripts/validate.ts.
import { isObj, isStr, type Validation } from '../../hub/content';
import { youtubeId } from '../../hub/media';
import { checkLang, tr, type Lang } from '../../hub/i18n';

export const MIN_SONGS = 3;
export const MAX_SONGS = 100;
/** Seconds of song heard before the stop, below which singing along can't really start. */
export const MIN_LISTEN = 5;
/** Longer than this (in words), the line to sing is a whole verse. */
export const MAX_LINE_WORDS = 12;

export interface Verso {
  title: string;
  artist: string;
  /** YouTube link or id. Best: "Official Audio" or "- Topic" channels, timed like the record. */
  youtube: string;
  /** Second where the clip starts (default 0): some seconds before the line, so the players sing along. */
  start?: number;
  /** Second where the music stops: the line to sing starts right here. */
  stop: number;
  /**
   * The words that come after the stop, shown after the check: written by hand by whoever makes the content
   * (the "Crea con l'IA" prompt and the skill leave it out). Without it the song itself, starting again, is the judge.
   */
  answer?: string;
  year?: number;
}

export interface ContinuaSet {
  lang?: Lang;
  title: string;
  description?: string;
  author?: string;
  songs: Verso[];
}

export const wordsOf = (s: string) => s.trim().split(/\s+/).filter(Boolean).length;

export function validateContinua(data: unknown): Validation {
  const errors: string[] = [];
  const warnings: string[] = [];
  if (!isObj(data)) return { errors: [tr('Il file deve essere un oggetto JSON', 'The file must be a JSON object')], warnings };
  checkLang(data, errors);
  if (!isStr(data.title)) errors.push(tr('Manca il titolo ("title")', 'The title is missing ("title")'));
  if (!Array.isArray(data.songs) || data.songs.length < MIN_SONGS) {
    errors.push(tr(`Servono almeno ${MIN_SONGS} canzoni ("songs")`, `At least ${MIN_SONGS} songs are needed ("songs")`));
    return { errors, warnings };
  }
  if (data.songs.length > MAX_SONGS) errors.push(tr(`Al massimo ${MAX_SONGS} canzoni`, `At most ${MAX_SONGS} songs`));
  const ids = new Set<string>();
  data.songs.forEach((s, i) => {
    const where = tr(`Canzone ${i + 1}`, `Song ${i + 1}`);
    if (!isObj(s)) return errors.push(`${where}: ${tr('non valida', 'not valid')}`);
    const name = `${where}${isStr(s.title) ? ` (${s.title})` : ''}`;
    if (!isStr(s.title)) errors.push(`${where}: ${tr('manca il titolo', 'the title is missing')}`);
    if (!isStr(s.artist)) errors.push(`${name}: ${tr("manca l'artista", 'the artist is missing')}`);
    const id = isStr(s.youtube) ? youtubeId(s.youtube.trim()) : null;
    if (!id) errors.push(`${name}: ${tr('link YouTube mancante o non valido', 'YouTube link missing or not valid')}`);
    else if (ids.has(id)) warnings.push(`${name}: ${tr('video ripetuto', 'repeated video')}`);
    else ids.add(id);
    const start = s.start ?? 0;
    if (typeof start !== 'number' || start < 0) errors.push(`${name}: ${tr('"start" deve essere un numero di secondi', '"start" must be a number of seconds')}`);
    if (typeof s.stop !== 'number' || !Number.isFinite(s.stop) || s.stop <= 0)
      errors.push(`${name}: ${tr('manca il secondo in cui si ferma la musica ("stop")', 'the second where the music stops is missing ("stop")')}`);
    else if (typeof start === 'number' && s.stop - start < MIN_LISTEN)
      errors.push(
        `${name}: ${tr(`la musica deve fermarsi almeno ${MIN_LISTEN} secondi dopo l'inizio ("stop" dopo "start")`, `the music must stop at least ${MIN_LISTEN} seconds after the start ("stop" after "start")`)}`,
      );
    if (s.answer !== undefined && typeof s.answer !== 'string') errors.push(`${name}: ${tr('"answer" deve essere un testo', '"answer" must be a text')}`);
    else if (isStr(s.answer) && wordsOf(s.answer) > MAX_LINE_WORDS)
      warnings.push(`${name}: ${tr(`verso lungo (meglio al massimo ${MAX_LINE_WORDS} parole)`, `long line (better at most ${MAX_LINE_WORDS} words)`)}`);
  });
  return { errors, warnings };
}
