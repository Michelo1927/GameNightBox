// Quizzes loaded from a code, kept in this browser's localStorage.
import type { LoadedQuiz } from './load';
import { freeSlug, restartSaves, samePlaces } from '../../../hub/edited';
import { movePlayed } from '../../../hub/played';
import { savedSlots } from '../../../hub/content';
import { slugify, validateQuiz, type Quiz } from './schema';
import { resetGame, type GameState } from '../state';
import { tr } from '../../../hub/i18n';

const KEY = 'jeopardy-quiz:imported';

type Store = Record<string, { quiz: Quiz; added: number }>;

function read(): Store {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? '{}') as Store;
  } catch {
    return {};
  }
}

function write(store: Store) {
  try {
    localStorage.setItem(KEY, JSON.stringify(store));
  } catch {
    throw new Error(tr('Spazio esaurito nel browser: elimina qualche quiz caricato e riprova', 'The browser is out of space: delete some loaded quizzes and try again'));
  }
}

/** Short stable hash, so loading the same quiz twice doesn't create duplicates. */
function hash(text: string) {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193);
  return (h >>> 0).toString(36).slice(0, 6);
}

export function importedQuizzes(): LoadedQuiz[] {
  return Object.entries(read())
    .sort(([, a], [, b]) => b.added - a.added)
    .map(([slug, { quiz, added }]) => {
      const { errors, warnings } = validateQuiz(quiz);
      return { slug, quiz, errors, warnings, imported: true, date: added };
    });
}

/** The parts of a quiz its games refer to by position (the final question is there or not: a list of one or none). */
const places = (q: Quiz) => ({ categories: q.categories, final: q.final ? [q.final] : [] });

/**
 * Saves a quiz on this device and returns its slug. `replace` is the slug of the copy being edited, which keeps it: the
 * games on it go on, or start over if a question was added, removed or moved. Throws if there is no room.
 */
export function saveImported(quiz: Quiz, replace?: string): string {
  const store = read();
  const text = JSON.stringify(quiz);
  const old = replace && Object.hasOwn(store, replace) ? store[replace].quiz : undefined;
  const slug =
    (old && replace) ??
    Object.keys(store).find((s) => JSON.stringify(store[s].quiz) === text) ??
    freeSlug(`c-${slugify(quiz.title) || 'quiz'}-${hash(text)}`, store);
  store[slug] = { quiz, added: Date.now() };
  write(store);
  if (old && !samePlaces(places(old), places(quiz), { categories: { questions: {} }, final: {} }))
    restartSaves<GameState>('jeopardy-quiz', slug, (g) => resetGame(g, quiz));
  return slug;
}

export function removeImported(slug: string) {
  const store = read();
  delete store[slug];
  write(store);
  movePlayed('jeopardy', slug, null);
  try {
    for (const [, k] of savedSlots(`jeopardy-quiz:game:${slug}`)) localStorage.removeItem(k);
  } catch {
    /* ignore */
  }
}
