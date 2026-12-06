import { lang } from '../../hub/i18n';
import { CHAIN_LENGTH, CLUES } from './schema';
import { levelOf, type Level } from '../../hub/levels';

type Form = Record<string, string | number | boolean>;

const TRICKS_IT = `  - scegli parole che possono continuare in tanti modi, così serve l'aiuto delle lettere o della parola dopo;
  - cambia significato alla stessa parola tra un legame e l'altro (es. SCUOLA → BANCO → NEBBIA: banco di scuola, banco di nebbia);
  - usa anche modi di dire, proverbi, titoli famosi di film, canzoni e libri, parole composte (es. VIA → VENTO: "Via col vento");`;
const TRICKS_EN = `  - choose words that can go on in many ways, so the revealed letters or the next word are needed;
  - change the meaning of the same word from one link to the next (e.g. PIGGY → BANK → RIVER: piggy bank, river bank);
  - also use idioms, proverbs, famous titles of movies, songs and books, compound words (e.g. GONE → WIND: "Gone with the Wind");`;

/** What each level means for the chains (the 5 December 2026 tournament chains were too easy for the group). */
const LEVEL_IT: Record<Level, string> = {
  facile: `- Livello: facile. Legami notissimi: ogni parola è quasi la prima che viene in mente (es. PANE → BURRO → ARACHIDI, CROCE → ROSSA).
  Evita nomi propri poco noti.`,
  medio: `- Livello: medio. Legami noti a tutti, ma non sempre il primo che viene in mente: almeno 2-3 passaggi per catena meno ovvi
  (es. SCUOLA → BANCO → NEBBIA: banco di scuola, banco di nebbia). Evita nomi propri poco noti.`,
  'medio-difficile': `- Livello: medio-difficile. Una catena dove ogni parola è la prima che viene in mente è troppo facile:
  NON così: CLASSE → OPERAIA → APE → REGINA → MADRE, oppure CROCE → ROSSA → BANDIERA, ACQUA → PASSATA → POMODORO.
  Per renderla più difficile (ma sempre giusta):
${TRICKS_IT}
  - al massimo un legame "scontato" per catena.
  Evita nomi propri poco noti ed espressioni che conoscono in pochi.`,
  difficile: `- Livello: difficile. Nessun legame scontato: ogni parola deve far pensare, anche con qualche lettera scoperta.
${TRICKS_IT}
  - mescola più tipi di legame nella stessa catena.
  I legami devono comunque esistere davvero ed essere riconoscibili una volta scoperti: niente espressioni che conoscono in pochi.`,
};

const LEVEL_EN: Record<Level, string> = {
  facile: `- Level: easy. Very well-known links: each word is almost the first that comes to mind (e.g. BREAD → BUTTER → PEANUT, RED → CROSS).
  Avoid little-known proper names.`,
  medio: `- Level: medium. Links everyone knows, but not always the first that comes to mind: at least 2-3 less obvious steps per chain
  (e.g. PIGGY → BANK → RIVER: piggy bank, river bank). Avoid little-known proper names.`,
  'medio-difficile': `- Level: medium-hard. A chain where every word is the first that comes to mind is too easy:
  NOT like this: WORKER → BEE → QUEEN → MOTHER, or RED → CROSS → WORD, TOMATO → SAUCE → PAN.
  To make it harder (but always fair):
${TRICKS_EN}
  - at most one "obvious" link per chain.
  Avoid little-known proper names and expressions few people know.`,
  difficile: `- Level: hard. No obvious links: every word must make people think, even with a few letters revealed.
${TRICKS_EN}
  - mix several kinds of link in the same chain.
  The links must still really exist and be recognisable once found: no expressions few people know.`,
};

/** Prompt for any AI chat: ChatGPT, Claude, Gemini… (also the reference for the Claude Code skill). */
export function prompt(f: Form): string {
  if (lang === 'en') return promptEn(f);
  const chains = Number(f.chains) || 4;
  const finals = Number(f.finals) || 0;
  const topic = String(f.topic ?? '').trim();
  const audience = String(f.audience ?? '').trim();
  return `Crea un gioco "Catena di parole" in italiano per una serata tra amici a squadre.

Tema: ${topic || 'nessuno in particolare: parole ed espressioni della lingua italiana di tutti i giorni'}.
Pubblico: ${audience || 'amici italiani tra i 20 e i 40 anni'}.

COME FUNZIONA
Una catena è fatta di ${CHAIN_LENGTH} parole: ognuna è legata alla successiva da un'espressione, un modo di dire,
una parola composta o un titolo famoso in italiano. Si vedono solo la prima e l'ultima parola; le squadre indovinano
quelle in mezzo, partendo da quelle accanto a una parola già scoperta, con l'aiuto delle lettere che si scoprono man mano.
Esempio di catena: PANE → BURRO → ARACHIDI → NOCCIOLINE … (pane e burro, burro di arachidi, arachidi e noccioline).
${finals ? `\nNel finale c'è una parola misteriosa e ${CLUES} indizi: ogni indizio è legato alla parola misteriosa allo stesso modo
(es. parola GATTO: indizi STIVALI, RANDAGIO, TOPO, NERO, MIAGOLARE).\n` : ''}
REGOLE
- Crea ${chains} catene di ${CHAIN_LENGTH} parole ciascuna.
- Ogni parola è UNA sola parola, solo lettere (niente spazi, apostrofi o trattini), da 3 a 12 lettere.
- Ogni legame tra due parole vicine deve esistere davvero e, una volta scoperto, tutti lo devono riconoscere (es. "carta di credito",
  "colpo di fulmine", "fuori luogo"). Il legame vale in entrambe le direzioni di lettura.
- Una parola non può comparire due volte nella stessa catena.
- Per ogni catena scrivi in "links" i ${CHAIN_LENGTH - 1} legami, uno per passaggio (es. "pane e burro").
${LEVEL_IT[levelOf(f.level)]}
${finals ? `- Crea ${finals} parole finali, ognuna con ${CLUES} indizi di una sola parola, dal più difficile al più facile (il primo indizio da solo non deve bastare). Gli indizi non devono contenere la parola misteriosa.\n` : ''}
FORMATO
Rispondi SOLO con un blocco di codice JSON valido, senza altro testo:
{
  "title": "Titolo del gioco",
  "description": "Una riga di descrizione",
  "catene": [
    { "words": ["PANE", "BURRO", "…", "…", "…", "…", "…", "…"], "links": ["pane e burro", "burro di arachidi", "…", "…", "…", "…", "…"] }
  ]${finals ? `,\n  "finali": [\n    { "answer": "…", "clues": ["…", "…", "…", "…", "…"] }\n  ]` : ''}
}`;
}

function promptEn(f: Form): string {
  const chains = Number(f.chains) || 4;
  const finals = Number(f.finals) || 0;
  const topic = String(f.topic ?? '').trim();
  const audience = String(f.audience ?? '').trim();
  return `Create a "Word Chain!" game in English for a team game night with friends.

Theme: ${topic || 'none in particular: everyday English words and expressions'}.
Players: ${audience || 'friends between 20 and 40'}.

HOW IT WORKS
A chain is made of ${CHAIN_LENGTH} words: each one is linked to the next by an expression, an idiom,
a compound word or a famous title in English. Only the first and the last word are shown; the teams guess
the ones in between, starting next to a word already found, helped by the letters revealed as they go.
Example chain: BREAD → BUTTER → PEANUT → GALLERY … (bread and butter, peanut butter, peanut gallery).
${finals ? `\nIn the final there is a mystery word and ${CLUES} clues: each clue is linked to the mystery word in the same way
(e.g. word CAT: clues BOOTS, ALLEY, MOUSE, BLACK, MEOW).\n` : ''}
RULES
- Create ${chains} chains of ${CHAIN_LENGTH} words each.
- Each word is ONE single word, letters only (no spaces, apostrophes or hyphens), from 3 to 12 letters.
- Each link between two neighbouring words must really exist and, once found, everyone must recognise it (e.g. "credit card",
  "love at first sight", "out of place"). The link works in both reading directions.
- A word can't appear twice in the same chain.
- For each chain write the ${CHAIN_LENGTH - 1} links in "links", one per step (e.g. "bread and butter").
${LEVEL_EN[levelOf(f.level)]}
${finals ? `- Create ${finals} final words, each with ${CLUES} one-word clues, from the hardest to the easiest (the first clue alone must not be enough). The clues must not contain the mystery word.\n` : ''}
FORMAT
Answer ONLY with a valid JSON code block, with no other text:
{
  "lang": "en",
  "title": "Game title",
  "description": "A one-line description",
  "catene": [
    { "words": ["BREAD", "BUTTER", "…", "…", "…", "…", "…", "…"], "links": ["bread and butter", "peanut butter", "…", "…", "…", "…", "…"] }
  ]${finals ? `,\n  "finali": [\n    { "answer": "…", "clues": ["…", "…", "…", "…", "…"] }\n  ]` : ''}
}`;
}

