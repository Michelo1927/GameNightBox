import { lang } from '../../hub/i18n';

type Form = Record<string, string | number | boolean>;

/**
 * Prompt for any AI chat: ChatGPT, Claude, Gemini… (also the reference for the Claude Code skill).
 * It doesn't ask for the words of the songs: the host writes the line by hand in the editor if they want it on screen,
 * otherwise the song itself, starting again, is the judge.
 */
export function prompt(f: Form): string {
  if (lang === 'en') return promptEn(f);
  const n = Number(f.songs) || 16;
  const topic = String(f.topic ?? '').trim();
  const audience = String(f.audience ?? '').trim();
  return `Prepara le canzoni per "Continua tu!", un gioco a squadre da serata: parte una canzone famosa, tutti cantano insieme
e a un certo punto la musica si ferma. La squadra di turno deve continuare da sola il verso, senza musica; poi la canzone
riparte e si sente se era giusto.

Tema: ${topic || 'grandi successi italiani e internazionali da cantare, dagli anni 80 a oggi'}.
Pubblico: ${audience || 'amici italiani tra i 20 e i 40 anni'}.

REGOLE
- ${n} canzoni che il pubblico indicato sa cantare: ritornelli e versi famosi, non pezzi che conoscono solo i fan.
- Varia artisti e periodi; niente due canzoni dello stesso artista.
- Per ogni canzone serve il link YouTube del video UFFICIALE, meglio la versione "Official Audio" o quella dei canali
  "- Topic": hanno gli stessi tempi del disco, senza introduzioni parlate. Se hai la ricerca web, cerca ogni video e usa
  il link vero; se non sei sicuro, scrivi il link più probabile: il gioco li controlla uno per uno.
- "stop": il secondo esatto (anche con un decimale, es. 47.5) in cui la musica si ferma, cioè appena prima di un verso
  famoso di 4-8 parole che le squadre dovranno cantare da sole (di solito l'inizio del ritornello).
- "start": il secondo da cui parte la canzone, 12-20 secondi prima dello stop, così si canta insieme prima di restare soli.
- Se non sei sicuro dei secondi, scrivi la stima migliore: l'host li sistema ascoltando, con un pulsante.
- NON scrivere il testo delle canzoni: il verso giusto, se vuole, lo aggiunge l'host.
- "year": anno di uscita.

FORMATO
Rispondi SOLO con un blocco di codice JSON valido, senza altro testo:
{
  "title": "Titolo della serie",
  "description": "Una riga di descrizione",
  "songs": [
    { "title": "…", "artist": "…", "year": 1999, "youtube": "https://www.youtube.com/watch?v=…", "start": 30, "stop": 47.5 }
  ]
}`;
}

function promptEn(f: Form): string {
  const n = Number(f.songs) || 16;
  const topic = String(f.topic ?? '').trim();
  const audience = String(f.audience ?? '').trim();
  return `Prepare the songs for "Finish the Line!", a team party game: a famous song starts, everyone sings along and at some
point the music stops. The team whose turn it is must carry on the line on its own, without music; then the song starts
again and everyone hears if it was right.

Theme: ${topic || 'big international singalong hits from the 80s to today'}.
Players: ${audience || 'friends between 20 and 40'}.

RULES
- ${n} songs these players can sing: famous choruses and lines, not tracks only the fans know.
- Vary artists and periods; no two songs by the same artist.
- For each song you need the YouTube link of the OFFICIAL video, best the "Official Audio" version or the one from the
  "- Topic" channels: they are timed like the record, with no spoken intros. If you have web search, look up each video
  and use the real link; if you're not sure, write the most likely link: the game checks them one by one.
- "stop": the exact second (one decimal is fine, e.g. 47.5) where the music stops, right before a famous line of 4-8
  words that the teams will have to sing on their own (usually the start of the chorus).
- "start": the second the song starts from, 12-20 seconds before the stop, so everyone sings along before being left alone.
- If you're not sure of the seconds, write your best guess: the host fixes them by ear, with a button.
- DO NOT write the words of the songs: the host adds the right line if they want.
- "year": release year.

FORMAT
Answer ONLY with a valid JSON code block, with no other text:
{
  "lang": "en",
  "title": "Title of the set",
  "description": "A one-line description",
  "songs": [
    { "title": "…", "artist": "…", "year": 1999, "youtube": "https://www.youtube.com/watch?v=…", "start": 30, "stop": 47.5 }
  ]
}`;
}
