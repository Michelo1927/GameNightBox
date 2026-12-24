// The content of a game other than Jeopardy: content/<game>/<slug>.json in the repo,
// plus what was made or loaded on this device (kept in localStorage), each with its date.
import siteDates from 'virtual:content-dates';
import { gameKey, isVisible, savedSlots, type Library, type Loaded, type Validation } from './content';
import { freeSlug, restartSaves, samePlaces, type Lists } from './edited';
import { movePlayed } from './played';
import { hash, slugify } from './text';
import { tr } from './i18n';

interface Saves<G> {
  /** The parts of the content that a saved game refers to by position. */
  lists: Lists;
  /** The same game from the start, with the same teams and options. */
  restart: (g: G) => G;
}

/**
 * `modules` comes from the game's own `import.meta.glob('/content/<game>/*.json', { eager: true, import: 'default' })`
 * (Vite needs a literal path there, so each game calls it itself). `saves` is for the games on a content that gets edited.
 */
export function library<T, G>(game: string, modules: Record<string, unknown>, validate: (data: unknown) => Validation, saves: Saves<G>): Library<T> {
  const key = `gnb:${game}:local`;
  // When each one was saved on this device (ms), kept apart so the saved content keeps its old shape.
  const datesKey = `gnb:${game}:local-dates`;
  const site: Loaded<T>[] = Object.entries(modules)
    .map(([path, data]) => ({
      slug: path.split('/').pop()!.replace(/\.json$/, ''),
      data: data as T,
      errors: validate(data).errors,
      date: siteDates[path],
    }))
    .sort((a, b) => a.slug.localeCompare(b.slug));

  const read = <S>(k: string): Record<string, S> => {
    try {
      return JSON.parse(localStorage.getItem(k) ?? '{}') as Record<string, S>;
    } catch {
      return {};
    }
  };
  /** Returns false when the browser has no room left (what was saved before is still there). */
  const write = (k: string, store: object) => {
    try {
      localStorage.setItem(k, JSON.stringify(store));
      return true;
    } catch {
      return false;
    }
  };
  const local = (): Loaded<T>[] => {
    const dates = read<number>(datesKey);
    return Object.entries(read<T>(key)).map(([slug, data]) => ({ slug, data, errors: validate(data).errors, local: true, date: dates[slug] }));
  };

  /** Checked every time, so a content appears at its hour without a new version of the site. */
  const all = () => [...local(), ...site.filter((c) => isVisible(c.data))];

  return {
    all,
    find: (slug) => all().find((c) => c.slug === slug),
    saveLocal(data, replace) {
      const store = read<T>(key);
      const text = JSON.stringify(data);
      const old = replace && Object.hasOwn(store, replace) ? store[replace] : undefined;
      const slug =
        (old && replace) ??
        Object.keys(store).find((s) => JSON.stringify(store[s]) === text) ??
        freeSlug(`c-${slugify(data.title) || game}-${hash(text)}`, store);
      delete store[slug];
      if (!write(key, { [slug]: data, ...store }))
        throw new Error(tr('Spazio esaurito su questo dispositivo: togli qualcosa che non usi più e riprova.', "This device is out of space: remove something you don't use any more and try again."));
      write(datesKey, { ...read<number>(datesKey), [slug]: Date.now() });
      if (old && !samePlaces(old, data, saves.lists)) restartSaves(`gnb:${game}`, slug, saves.restart);
      return slug;
    },
    removeLocal(slug) {
      const store = read<T>(key);
      const dates = read<number>(datesKey);
      delete store[slug];
      delete dates[slug];
      write(key, store);
      write(datesKey, dates);
      movePlayed(game, slug, null);
      try {
        for (const [, k] of savedSlots(gameKey(game, slug, 0))) localStorage.removeItem(k);
      } catch {
        /* nothing saved */
      }
    },
  };
}
