import { tr } from './i18n';

/** How hard the content made with an AI chat should be ("Crea con l'IA" and packs). Each game's prompt says what it means. */
export type Level = 'facile' | 'medio' | 'medio-difficile' | 'difficile';

/** The group that plays most finds the easier levels too easy: this is the default. */
export const DEFAULT_LEVEL: Level = 'medio-difficile';

export const LEVEL_CHOICES: { value: Level; label: string }[] = [
  { value: 'facile', label: tr('Facile', 'Easy') },
  { value: 'medio', label: tr('Medio', 'Medium') },
  { value: 'medio-difficile', label: tr('Medio-difficile', 'Medium-hard') },
  { value: 'difficile', label: tr('Difficile', 'Hard') },
];

/** The level in a form (older forms and packs have none: the default). */
export const levelOf = (v: unknown): Level => (LEVEL_CHOICES.some((c) => c.value === v) ? (v as Level) : DEFAULT_LEVEL);

/** The form field, the same in every game. */
export const levelField = () => ({ key: 'level', label: tr('Livello di difficoltà', 'Difficulty level'), type: 'choice' as const, choices: LEVEL_CHOICES });
