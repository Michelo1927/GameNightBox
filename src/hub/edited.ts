// A content saved on this device keeps its slug when it is edited, so its games stay linked to it. The games save what was
// played by position (question 3, list 2…): they can go on if only the texts changed, not if the positions did.
import { savedSlots } from './content';
import { loadSaved } from './useSaved';

/** The lists of a content that games refer to by position, with the lists inside their items: { liste: { answers: {} } }. */
export interface Lists {
  [key: string]: Lists;
}

type Fields = Record<string, unknown>;

/** What says nothing about an item, so an editor may drop it: missing, empty, zero. */
const isEmpty = (v: unknown): boolean =>
  !v || (typeof v === 'string' && !v.trim()) || (typeof v === 'object' && Object.values(v).every(isEmpty));

const text = (v: unknown) => (typeof v === 'string' ? v.trim().replace(/\s+/g, ' ') : v);

/** The fields of an item that say something (an item can be a plain text: its only field). */
const fieldsOf = (v: unknown): [string, unknown][] =>
  Object.entries(v && typeof v === 'object' ? (v as Fields) : { text: v }).filter(([, x]) => !isEmpty(x));

/** Whether `is` says the same as `was`: fields that `was` had and `is` lost don't count. */
function same(was: unknown, is: unknown): boolean {
  if (isEmpty(is)) return isEmpty(was);
  if (Array.isArray(is)) return Array.isArray(was) && was.length === is.length && is.every((x, i) => same(was[i], x));
  if (typeof is !== 'object') return text(was) === text(is);
  return !!was && typeof was === 'object' && fieldsOf(is).every(([k, x]) => same((was as Fields)[k], x));
}

/** How many fields of `is` were the same in `was`. */
const shared = (was: unknown, is: unknown) => {
  const old = Object.fromEntries(fieldsOf(was));
  return fieldsOf(is).filter(([k, x]) => same(old[k], x)).length;
};

const listOf = (v: unknown, key: string): unknown[] => {
  const x = (v as Fields | undefined)?.[key];
  return Array.isArray(x) ? x : [];
};

/**
 * Whether every item is still in its place: none added, removed or moved (their texts may have changed). An item was
 * moved if most of it was in another place, more than in its own: so it is noticed even if a text was corrected too.
 */
export function samePlaces(before: unknown, after: unknown, lists: Lists): boolean {
  return Object.entries(lists).every(([key, inner]) => {
    const a = listOf(before, key);
    const b = listOf(after, key);
    if (a.length !== b.length) return false;
    return b.every((is, j) => {
      const own = same(a[j], is) ? Infinity : Math.max(shared(a[j], is), fieldsOf(is).length / 2);
      return !a.some((was, i) => i !== j && shared(was, is) > own) && samePlaces(a[j], is, inner);
    });
  });
}

/** Starts over every saved game on a content, the tournament's too. `prefix` is what their keys start with ("gnb:asta"). */
export function restartSaves<G>(prefix: string, slug: string, restart: (g: G) => G) {
  for (const [, key] of [...savedSlots(`${prefix}:game:${slug}`), ...savedSlots(`${prefix}:torneo:${slug}`)]) {
    const g = loadSaved<G>(key);
    if (!g) continue;
    try {
      localStorage.setItem(key, JSON.stringify(restart(g)));
    } catch {
      /* storage unavailable */
    }
  }
}

/** A slug nothing is saved under yet: an edited content keeps the one made from its old text. */
export function freeSlug(slug: string, store: object): string {
  let free = slug;
  for (let n = 2; Object.hasOwn(store, free); n++) free = `${slug}-${n}`;
  return free;
}
