import { lang } from '../../hub/i18n';
import { LETTERS_EN, LETTERS_IT } from './schema';
import { levelOf, type Level } from '../../hub/levels';

type Form = Record<string, string | number | boolean>;

const TOPICS_IT = "Varia gli argomenti all'interno della stessa ruota (storia, mitologia, letteratura, arte, musica, scienza, geografia, cinema, sport, lingua italiana).";
const TOPICS_EN = 'Vary the topics within the same wheel (history, mythology, literature, art, music, science, geography, movies, sport, language).';

/** What each level means for the clues (the 5 December 2026 tournament wheels are the medium-hard level). */
const LEVEL_IT: Record<Level, string> = {
  facile: `- Livello: facile, adatto a tutto il tavolo (anche ragazzi). ${TOPICS_IT}
  Esempi del livello: "Il continente di Cina e India" → Asia, "L'animale col collo più lungo" → Giraffa, "Il pianeta rosso" → Marte.`,
  medio: `- Livello: medio, cultura generale da scuola superiore. ${TOPICS_IT}
  Niente definizioni da bambini come "L'animale col collo più lungo" → Giraffa. Esempi del livello: "Il vulcano che nel 79 d.C. distrusse Pompei" → Vesuvio,
  "I quaranta giorni prima di Pasqua" → Quaresima, "La capitale della Finlandia" → Helsinki, "Il filosofo allievo di Socrate e maestro di Aristotele" → Platone.`,
  'medio-difficile': `- Livello: medio-difficile, per giocatori a cui piacciono i quiz. ${TOPICS_IT}
  Troppo facili, da NON fare: "Il continente di Cina e India" → Asia, "L'animale col collo più lungo" → Giraffa,
  "Il fiore simbolo dell'amore" → Rosa, "Il pianeta rosso" → Marte.
  Il livello giusto: "La nave con cui Giasone cercò il vello d'oro" → Argo, "Il fiume che Cesare attraversò dicendo
  'il dado è tratto'" → Rubicone, "Il personaggio di Goethe che vende l'anima a Mefistofele" → Faust,
  "Il metallo più leggero, usato nelle batterie dei telefoni" → Litio, "Il mare tra la Calabria e la Grecia" → Ionio.
  Al massimo 2-3 definizioni facili per ruota, per tenere il ritmo; mai domande da specialisti o risposte che nessuno conosce.`,
  difficile: `- Livello: difficile, per esperti di quiz: quasi tutte le definizioni sono impegnative. ${TOPICS_IT}
  Esempi del livello: "Il compositore del Bolero" → Ravel, "L'elemento chimico con simbolo W" → Tungsteno, "La capitale della Mongolia" → Ulan Bator,
  "Il poeta latino delle Metamorfosi" → Ovidio. Mai nozioni da specialisti: sentita la risposta, si deve dire "ah, giusto!".`,
};

const LEVEL_EN: Record<Level, string> = {
  facile: `- Level: easy, fit for the whole table (teenagers too). ${TOPICS_EN}
  Examples of the level: "The continent of China and India" → Asia, "The animal with the longest neck" → Giraffe, "The red planet" → Mars.`,
  medio: `- Level: medium, high-school general knowledge. ${TOPICS_EN}
  No children's clues like "The animal with the longest neck" → Giraffe. Examples of the level: "The volcano that destroyed Pompeii in 79 AD" → Vesuvius,
  "The capital of Finland" → Helsinki, "The philosopher who was Socrates' pupil and Aristotle's teacher" → Plato.`,
  'medio-difficile': `- Level: medium-hard, for players who like quizzes. ${TOPICS_EN}
  Too easy, DON'T: "The continent of China and India" → Asia, "The animal with the longest neck" → Giraffe,
  "The flower symbol of love" → Rose, "The red planet" → Mars.
  The right level: "The ship Jason sailed in search of the Golden Fleece" → Argo, "The river Caesar crossed saying
  'the die is cast'" → Rubicon, "Goethe's character who sells his soul to Mephistopheles" → Faust,
  "The lightest metal, used in phone batteries" → Lithium, "The sea between southern Italy and Greece" → Ionian.
  At most 2-3 easy clues per wheel, to keep the pace; never specialist questions or answers nobody knows.`,
  difficile: `- Level: hard, for quiz experts: almost every clue is a challenge. ${TOPICS_EN}
  Examples of the level: "The composer of Boléro" → Ravel, "The chemical element with symbol W" → Tungsten, "The capital of Mongolia" → Ulaanbaatar,
  "The Latin poet of the Metamorphoses" → Ovid. Never specialist notions: once the answer is heard, people must say "oh, right!".`,
};

/** Prompt for any AI chat: ChatGPT, Claude, Gemini… (also the reference for the Claude Code skill). */
export function prompt(f: Form): string {
  if (lang === 'en') return promptEn(f);
  const LETTERS = LETTERS_IT;
  const n = Number(f.teams) || 2;
  const topic = String(f.topic ?? '').trim();
  const audience = String(f.audience ?? '').trim();
  return `Crea un gioco "Passaparola!" in italiano per una serata tra amici a squadre.

Tema: ${topic || 'cultura generale varia (cinema, musica, geografia, storia, cucina, sport, scienza, parole comuni)'}.
Pubblico: ${audience || 'amici italiani tra i 20 e i 40 anni'}.

COME FUNZIONA
Ogni squadra ha una sua ruota con le ${LETTERS.length} lettere dell'alfabeto italiano, in quest'ordine:
${LETTERS.join(' ')}
Per ogni lettera c'è una definizione e la risposta deve INIZIARE con quella lettera ("type": "inizia"),
oppure, solo per le lettere difficili, CONTENERE quella lettera ("type": "contiene").

REGOLE
- Crea ${n} ruote, una per squadra. Ogni ruota ha tutte le ${LETTERS.length} lettere, nell'ordine sopra.
- Le ruote devono essere ugualmente difficili: alla stessa lettera, difficoltà simile ma risposte diverse.
- Nessuna risposta ripetuta tra le ruote.
- Risposta: preferibilmente UNA parola (nome comune, nome proprio, verbo all'infinito), senza articolo.
  La risposta deve davvero iniziare con la lettera (o contenerla se "contiene"): controllala lettera per lettera.
- Usa "contiene" solo quando serve (tipicamente H, Q, Z e qualche volta U, V). Nella definizione non dire se inizia o contiene: lo mostra il gioco.
- Definizione: chiara, una sola risposta possibile, massimo 200 caratteri, stile quiz TV.
  Esempi: N, inizia → "Il grande fiume dell'Egitto" → "Nilo"; Q, contiene → "Lo è un numero diviso per due senza resto" → "Pari" NO
  (non contiene la Q!), meglio Q, contiene → "Si usa per spegnere la sete" → "Acqua".
- La definizione non deve contenere la risposta né parole della stessa famiglia.
${LEVEL_IT[levelOf(f.level)]}
- "accept": facoltativo, altre risposte valide (sinonimi, grafie diverse), che rispettino anche loro la lettera.

FORMATO
Rispondi SOLO con un blocco di codice JSON valido, senza altro testo:
{
  "title": "Titolo del gioco",
  "description": "Una riga di descrizione",
  "ruote": [
    {
      "items": [
        { "letter": "A", "type": "inizia", "question": "…", "answer": "…" },
        { "letter": "B", "type": "inizia", "question": "…", "answer": "…", "accept": ["…"] },
        { "letter": "H", "type": "contiene", "question": "…", "answer": "…" }
        // … tutte le ${LETTERS.length} lettere, fino alla Z
      ]
    }
    // … ${n} ruote in tutto
  ]
}`;
}

function promptEn(f: Form): string {
  const LETTERS = LETTERS_EN;
  const n = Number(f.teams) || 2;
  const topic = String(f.topic ?? '').trim();
  const audience = String(f.audience ?? '').trim();
  return `Create an "Alphabet Wheel!" game in English for a team game night with friends.

Theme: ${topic || 'mixed general knowledge (movies, music, geography, history, food, sport, science, everyday words)'}.
Players: ${audience || 'friends between 20 and 40'}.

HOW IT WORKS
Each team has its own wheel with the ${LETTERS.length} letters of the English alphabet, in this order:
${LETTERS.join(' ')}
For each letter there is a clue and the answer must START with that letter ("type": "inizia", which means "starts with"),
or, only for the hard letters, CONTAIN that letter ("type": "contiene", which means "contains").
Keep these two Italian values exactly as written: they are the file format.

RULES
- Create ${n} wheels, one per team. Each wheel has all ${LETTERS.length} letters, in the order above.
- The wheels must be equally hard: at the same letter, similar difficulty but different answers.
- No answer repeated between the wheels.
- Answer: preferably ONE word (common noun, proper name, verb), without an article.
  The answer must really start with the letter (or contain it if "contiene"): check it letter by letter.
- Use "contiene" only when needed (typically Q, X, Z and sometimes J, K, Y). In the clue don't say whether it starts with or contains the letter: the game shows it.
- Clue: clear, only one possible answer, 200 characters at most, TV quiz style.
  Examples: N, inizia → "The great river of Egypt" → "Nile"; X, contiene → "The opposite of the minimum" → "Most" NO
  (it doesn't contain the X!), better X, contiene → "The opposite of the minimum" → "Maximum".
- The clue must not contain the answer or words of the same family.
${LEVEL_EN[levelOf(f.level)]}
- "accept": optional, other valid answers (synonyms, other spellings), that also respect the letter.

FORMAT
Answer ONLY with a valid JSON code block, with no other text:
{
  "lang": "en",
  "title": "Game title",
  "description": "A one-line description",
  "ruote": [
    {
      "items": [
        { "letter": "A", "type": "inizia", "question": "…", "answer": "…" },
        { "letter": "B", "type": "inizia", "question": "…", "answer": "…", "accept": ["…"] },
        { "letter": "X", "type": "contiene", "question": "…", "answer": "…" }
        // … all ${LETTERS.length} letters, up to Z
      ]
    }
    // … ${n} wheels in all
  ]
}`;
}
