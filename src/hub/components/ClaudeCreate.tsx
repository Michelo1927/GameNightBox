import { useState, type ReactNode } from 'react';
import type { Validation } from '../content';
import { copyText } from '../text';
import { BackPill } from './BackButton';
import TutorialButton from './Tutorial';
import { CLAUDE_TUTORIAL } from '../tutorials';
import { lang, tr } from '../i18n';

export interface Field {
  key: string;
  label: string;
  placeholder?: string;
  /** text (default), a number picker, a picker among named choices, or a checkbox. */
  type?: 'text' | 'number' | 'choice' | 'check';
  options?: number[];
  choices?: { value: string; label: string }[];
}

export type Form = Record<string, string | number | boolean>;

interface Props<T> {
  back: string;
  title: string;
  intro: ReactNode;
  fields: Field[];
  initial: Form;
  prompt: (form: Form) => string;
  validate: (data: unknown) => Validation;
  /** What was read, before playing. `update` lets the preview fix things (e.g. a YouTube link). */
  preview: (data: T, update: (data: T) => void) => ReactNode;
  /** Saves and opens the game; throws (with a message to show) if it can't be saved. */
  onPlay: (data: T) => void;
  /** Opens the result in the game's creator, to change it before playing. */
  onEdit?: (data: T) => void;
}

/** Where to paste the prompt: any AI chat works, these are the best known. */
export const AI_CHATS = [
  { name: 'ChatGPT', href: 'https://chatgpt.com/' },
  { name: 'Claude', href: 'https://claude.ai/new' },
  { name: 'Gemini', href: 'https://gemini.google.com/app' },
];

/** Links to open an AI chat in a new tab. */
export function AiLinks() {
  return (
    <div className="ai-links">
      <span className="muted">{tr('Apri:', 'Open:')}</span>
      {AI_CHATS.map((c) => (
        <a key={c.name} className="btn ghost" href={c.href} target="_blank" rel="noreferrer">
          {c.name} ↗
        </a>
      ))}
    </div>
  );
}

/** The AI may wrap the JSON in ``` fences or add a sentence: keep only the outermost {...}. */
export function extractJson(text: string): string {
  const start = text.indexOf('{');
  const end = text.lastIndexOf('}');
  return start >= 0 && end > start ? text.slice(start, end + 1) : text;
}

/** Reads what the AI answered: the data (null if it is not JSON) and what is wrong with it. */
export function readAnswer<T>(value: string, validate: (data: unknown) => Validation): { data: T | null; errors: string[] } {
  if (!value.trim()) return { data: null, errors: [] };
  let parsed: unknown;
  try {
    parsed = JSON.parse(extractJson(value));
  } catch {
    return { data: null, errors: [tr("Non riesco a leggere la risposta: copia tutto il blocco JSON che ha scritto l'IA.", "I can't read the answer: copy the whole JSON block the AI wrote.")] };
  }
  // Made from the English prompt: English content, even if the AI forgot the field.
  if (lang === 'en' && parsed && typeof parsed === 'object' && !Array.isArray(parsed) && !('lang' in parsed)) (parsed as Record<string, unknown>).lang = 'en';
  return { data: parsed as T, errors: validate(parsed).errors };
}

/** The message to paste back in the same chat so the AI fixes its JSON. */
export function fixRequest(errors: string[]): string {
  const list = errors.map((e) => `- ${e}`).join('\n');
  return tr(
    `Nel JSON che mi hai dato ci sono questi errori:\n${list}\n\nCorreggili e rispondi di nuovo SOLO con il JSON completo.`,
    `The JSON you gave me has these errors:\n${list}\n\nFix them and answer again with ONLY the complete JSON.`,
  );
}

/** The fields of a "Crea con l'IA" form (also used by the pack page). `hint` replaces a text field's placeholder. */
export function FormFields({ fields, form, set, hint }: { fields: Field[]; form: Form; set: (patch: Form) => void; hint?: (f: Field) => string | undefined }) {
  return (
    <>
    {fields.map((f) =>
      f.type === 'check' ? (
        <label className="cr-check" key={f.key}>
          <input type="checkbox" checked={!!form[f.key]} onChange={(e) => set({ [f.key]: e.target.checked })} />
          {f.label}
        </label>
      ) : f.type === 'choice' ? (
        <div className="cr-field" key={f.key}>
          <span className="cr-label">{f.label}</span>
          <div className="seg">
            {f.choices!.map((c) => (
              <button key={c.value} className={form[f.key] === c.value ? 'on' : ''} onClick={() => set({ [f.key]: c.value })}>
                {c.label}
              </button>
            ))}
          </div>
        </div>
      ) : f.type === 'number' ? (
        <div className="cr-field" key={f.key}>
          <span className="cr-label">{f.label}</span>
          <div className="seg">
            {f.options!.map((n) => (
              <button key={n} className={form[f.key] === n ? 'on' : ''} onClick={() => set({ [f.key]: n })}>
                {n}
              </button>
            ))}
          </div>
        </div>
      ) : (
        <label className="cr-field" key={f.key}>
          <span className="cr-label">{f.label}</span>
          <input value={String(form[f.key] ?? '')} onChange={(e) => set({ [f.key]: e.target.value })} placeholder={hint?.(f) ?? f.placeholder} />
        </label>
      ),
    )}
    </>
  );
}


/** #/<game>/claude: builds a prompt for any AI chat (ChatGPT, Claude, Gemini…); the JSON it answers with is pasted back here and played. */
export default function ClaudeCreate<T>({ back, title, intro, fields, initial, prompt, validate, preview, onPlay, onEdit }: Props<T>) {
  const [form, setForm] = useState<Form>(initial);
  const [copied, setCopied] = useState('');
  const [answer, setAnswer] = useState('');
  const [data, setData] = useState<T | null>(null);
  const [errors, setErrors] = useState<string[]>([]);
  const [notSaved, setNotSaved] = useState('');
  const text = prompt(form);
  const set = (patch: Form) => {
    setForm((f) => ({ ...f, ...patch }));
    setCopied('');
  };
  const copy = async (what: string, value: string) => setCopied((await copyText(value)) ? what : '');

  const read = (value: string) => {
    setAnswer(value);
    setNotSaved('');
    const r = readAnswer<T>(value, validate);
    setData(r.data);
    setErrors(r.errors);
  };
  const update = (d: T) => {
    setData(d);
    setErrors(validate(d).errors);
  };
  const fix = fixRequest(errors);
  const play = () => {
    try {
      onPlay(data!);
    } catch (e) {
      setNotSaved((e as Error).message);
    }
  };

  return (
    <div className="creator claude-page">
      <header className="cr-header">
        <BackPill label={tr('Esci', 'Exit')} />
        <h1>🤖 {title}</h1>
        <TutorialButton tutorial={CLAUDE_TUTORIAL} />
      </header>
      <p className="cr-tip">{intro}</p>

      <section className="cr-cat">
        <div className="cr-label">1 · {tr('Cosa vuoi', 'What you want')}</div>
        <FormFields fields={fields} form={form} set={set} />
      </section>

      <section className="cr-cat">
        <div className="cr-label">2 · {tr("Chiedi all'IA", 'Ask the AI')}</div>
        <button className="btn primary big" onClick={() => copy('prompt', text)}>
          {copied === 'prompt' ? tr('✓ Prompt copiato', '✓ Prompt copied') : tr('📋 Copia il prompt', '📋 Copy the prompt')}
        </button>
        <AiLinks />
        <details className="cr-more">
          <summary>{tr('Vedi il prompt', 'See the prompt')}</summary>
          <pre className="prompt-text">{text}</pre>
        </details>
      </section>

      <section className="cr-cat">
        <div className="cr-label">3 · {tr('Incolla la risposta', 'Paste the answer')}</div>
        <textarea rows={6} value={answer} onChange={(e) => read(e.target.value)} placeholder={tr("Incolla qui tutto quello che ha risposto l'IA…", 'Paste here everything the AI answered…')} />
        {errors.length > 0 && (
          <>
            <ul className="cr-error">
              {errors.slice(0, 8).map((e) => (
                <li key={e}>{e}</li>
              ))}
              {errors.length > 8 && <li>{tr(`…e altri ${errors.length - 8}`, `…and ${errors.length - 8} more`)}</li>}
            </ul>
            {data && (
              <button className="btn ghost" onClick={() => copy('fix', fix)}>
                {copied === 'fix'
                  ? tr('✓ Copiato: incollalo nella stessa chat', '✓ Copied: paste it in the same chat')
                  : tr("🔧 Copia la richiesta di correzione per l'IA", '🔧 Copy the fix request for the AI')}
              </button>
            )}
          </>
        )}
        {data && preview(data, update)}
        {data && (
          <button className="btn primary big" disabled={errors.length > 0} onClick={play}>
            ▶ {tr('Salva e gioca', 'Save and play')}
          </button>
        )}
        {notSaved && <p className="cr-error">{notSaved}</p>}
        {data && onEdit && (
          <button className="btn ghost" onClick={() => onEdit(data)}>
            ✏️ {errors.length ? tr('Correggilo a mano nel creatore', 'Fix it by hand in the creator') : tr('Modificalo nel creatore', 'Edit it in the creator')}
          </button>
        )}
      </section>
    </div>
  );
}
