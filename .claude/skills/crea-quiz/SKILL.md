---
name: crea-quiz
description: Crea un nuovo quiz Jeopardy (5 categorie × 5 domande da 100 a 500) nel formato di questo progetto, con domande di difficoltà crescente, media opzionali (immagini Wikimedia, YouTube) e pubblicazione su GitHub Pages. Usala quando l'utente chiede di creare, generare o preparare un quiz, anche indicando solo un tema o solo le categorie.
argument-hint: "tema: <tema>  |  categorie: <cat1>, <cat2>, ...  [livello: facile|medio|medio-difficile|difficile] [pubblico: ...] [media: sì/no]"
---

# Crea quiz

Crei un quiz per le serate a squadre dell'utente. Si gioca così: chi ha preparato il quiz fa da host,
risposta giusta = +punti, sbagliata = −punti. Quindi le domande devono avere **una risposta chiara e
breve** che l'host possa giudicare subito.

## 1. Capire la richiesta

Dagli argomenti (`$ARGUMENTS`) e dalla conversazione ricava:

| Cosa | Default se non indicato |
|---|---|
| **Modalità** | `tema: X` → scegli tu le 5 categorie. `categorie: A, B, ...` → usa *esattamente* quelle (stesso nome, stesso ordine) e scrivi solo le domande |
| Tema / occasione | chiedi, se mancano sia tema che categorie |
| Pubblico | amici adulti italiani, 20-35 anni, cultura generale |
| **Livello** | `medio-difficile` (vedi sotto). Si può chiedere `facile`, `medio` o `difficile` |
| Lingua | italiano |
| Media | includi alcune domande con immagini e/o canzoni da YouTube dove ha senso, senza esagerare |
| Titolo | proponilo tu, in linea col tema |

Se l'utente dà meno di 5 categorie, completa tu le mancanti e dillo. Se ne dà più di 5, chiedi quali tenere.
Fai al massimo **una** domanda di chiarimento, e solo se manca qualcosa di essenziale. Altrimenti procedi.

## 2. Leggere il formato

Prima di scrivere, leggi:
- `src/games/jeopardy/quiz/schema.ts`: tipi e regole di validazione (fonte di verità del formato);
- `quizzes/esempio/quiz.json`: esempio con tutti i tipi di domanda;
- i titoli e le categorie degli altri quiz in `quizzes/*/quiz.json`, per **non ripetere** categorie
  o domande già usate.

## 3. Scrivere le domande

### Scala di difficoltà (in ogni categoria)
- **100**: la sa più di metà del tavolo, ma ci si deve pensare un attimo. Mai la domanda che chiunque
  sa al primo colpo.
- **200**: media: metà delle squadre la sa.
- **300**: medio-difficile: serve conoscere bene l'argomento.
- **400**: difficile: la sa una squadra su tre.
- **500**: da appassionati, ma **non impossibile**: deve essere "ah, giusto!" quando si sente la
  risposta, non "e chi lo sapeva?".

La difficoltà deve crescere in modo evidente dentro ogni categoria. Rileggi ogni colonna e scambia le
domande se l'ordine non è giusto.

### Livello scelto
La scala e la tabella qui sotto sono il livello **medio-difficile**, quello di default. Se l'utente ha
chiesto un altro livello, usa la scala con esempi di quel livello in `LEVEL_IT` di
`src/games/jeopardy/creator/ClaudePage.tsx` (la stessa della pagina "Crea con l'IA"). In breve, rispetto
alla tabella: `difficile` sposta tutto di un gradino in su (gli esempi del 200 diventano il 100…),
`medio` di un gradino in giù, `facile` di due. Il controllo finale vale per qualunque livello.

### Calibrazione: il livello giusto per l'utente
**L'utente trova i quiz quasi sempre troppo facili** (torneo del 5 dicembre 2026: la Passaparola, rifatta
più difficile quella sera, era al livello giusto; Jeopardy e Catena erano troppo facili). Pubblico: amici
a cui piacciono i quiz e che hanno una buona cultura generale. Nel dubbio, scegli la domanda più difficile.

Troppo facili **anche per il 100** (domande vere del quiz `torneo-5-dicembre`, da non rifare così):
Statua della Libertà, quale città → New York · Anno dell'arrivo di Colombo → 1492 · Zampe di un insetto → 6 ·
Film Disney con Simba → Il re leone · Fiume di Parigi → Senna · Re dell'Olimpo → Zeus · Vero nome di Spider-Man.

Domande vere, per livello (domanda → risposta):

| Punti | Esempi |
|---|---|
| **100** | Cavallo alato → Pegaso · Re che trasformava in oro → Mida · Confine Europa-Asia → Urali · Martello di Thor → Mjolnir · Chi ha dipinto la Nascita di Venere → Botticelli · "Abbey Road" → Beatles · Supereroe che rompe la quarta parete → Deadpool · Luca Medici → Checco Zalone |
| **200** | Chi uccise il Minotauro → Teseo · Capitale del Canada → Ottawa · Nerone e l'incendio di Roma · Principessa amazzone → Wonder Woman · Città dei processi alle streghe, quale Stato → Massachusetts · Pasquale Petrolo → Lillo · Poutine → Canada |
| **300** | Città dell'attentato a Francesco Ferdinando → Sarajevo · Nobel 1903 per la radioattività → Marie Curie · Barbiere di Siviglia → Rossini · Nave dei Padri Pellegrini → Mayflower · Mammifero con la menopausa oltre all'uomo → Orca · Pasquale Zagaria → Lino Banfi · Köttbullar → Svezia |
| **400** | Capitale dell'Ecuador → Quito · Doppia elica del DNA → Watson e Crick · Animale con tre cuori e sangue blu → Polpo · Unica bandiera non rettangolare → Nepal · Peter Gene Hernandez → Bruno Mars · Anello che si basa sulla forza di volontà → Lanterna Verde · Significato di "karaoke" → orchestra vuota |
| **500** | Pittore del Giardino delle delizie → Bosch · Ultima parola di Kane in Quarto potere → Rosebud · Paese con più fusi orari (con i territori d'oltremare) → Francia · Nave di Giasone → Argo · Fiume del "dado è tratto" → Rubicone · Neve del Mago di Oz → amianto |

Cosa se ne ricava:
- **100 e 200 non sono regalati**: nomi famosi ma non i primissimi che vengono in mente, cose che si
  sanno ma a cui si deve pensare. "Chi/cos'è" diretti su cose da scuola elementare non vanno bene.
- **300-400**: cultura generale buona: il secondo nome più famoso di un argomento, capitali e fatti che
  non tutti ricordano, il "chi l'ha fatto" di un'opera famosa.
- **500**: il dettaglio meno noto di una cosa **famosa**, da appassionati. Non chiedere date precise,
  nomi di secondo piano, record sportivi, vincitori di edizioni minori o "chi ha creato X" quando X non è
  famosissimo: "vincitore di Sanremo 2009" o "chi ha creato Pac-Man" sono **impossibili**, non difficili.
- **Categorie di curiosità** ("lo sapevi che…"): qui il 500 può essere sorprendente (es. neve del Mago
  di Oz → amianto), ma solo se si può provare a indovinare o se la risposta fa dire "wow". La scelta
  multipla aiuta.
- **Nei formati a gioco la difficoltà la dà il formato**, non la nozione:
  - *prezzo*: dal più quotidiano (Ovetto Kinder) al più esotico (Rolex);
  - *travisati* (titolo/nome con lettere cambiate, con suggerimento tipo "una lettera modificata"):
    da Justin Beaver al 100 a Meryl Strip / Petallica al 500, con più lettere cambiate o un gioco di
    parole meno ovvio;
  - *indovina la canzone*: dalla hit che tutti conoscono a quella meno famosa o con un frammento più
    corto;
  - *indovina il personaggio*: l'indizio più vago è il 500 (es. "nasce il 31 luglio 1965"), il più
    chiaro il 100 (vedi sotto i due modi di scriverlo);
  - *loghi*: i loghi famosissimi (Mercedes, Apple, Nike, McDonald's, Mastercard, PlayStation…) sono
    **troppo facili** anche al 100. Usa marchi meno ovvi, loghi vecchi, un dettaglio ritagliato o un logo
    a cui manca un pezzo; il 500 deve essere un marchio che tutti hanno visto ma pochi ricordano;
  - *definizioni* (fobie, piatti tipici, nomi d'arte): dalla più intuitiva alla più rara.

### Controllo finale della difficoltà
Prima di mostrare il quiz, per **ogni** domanda chiediti: "sta bene accanto agli esempi del suo livello
nella tabella qui sopra?".
- Se una domanda la saprebbe chiunque al primo colpo (come quelle "troppo facili" qui sopra) → rendila
  più difficile o cambiala, anche se è un 100.
- Se una domanda da 400-500 la saprebbe metà del tavolo → spostala più in basso o cambiala.
- Se una domanda è più difficile del 500 più difficile degli esempi → sostituiscila.
Nel riepilogo per l'utente segnala le 1-2 domande di cui sei meno sicuro sul livello.

### Qualità
- Risposta **univoca** e breve (un nome, un numero, una parola). Se servono tolleranze
  ("accettare ±1 anno", "basta il cognome"), scrivile in `hostNote`.
- **Regole vs nota per l'host**: lo schermo lo vedono tutti.
  - `rules`: cosa devono fare i giocatori, mostrato con la domanda (es. "servono titolo e artista",
    "massimo 10 secondi", "valida entro ±10%").
  - `hostNote`: tolleranze e spiegazioni che possono suggerire la risposta (es. "accettare anche il
    solo cognome", "gli altri sono…"); compare **solo dopo** aver mostrato la risposta.
    Non mettere mai in `rules` qualcosa che aiuti a indovinare.
- **Verifica i fatti**. Se un dato non è sicuro, controllalo con una ricerca web oppure cambia domanda.
  Evita i fatti che cambiano nel tempo ("il più ricco del mondo", "l'ultimo vincitore") o fissa la data
  nella domanda ("nel 2024...").
- Varia lo stile: non 25 domande che iniziano tutte con "Qual è...".
- La domanda non deve contenere la risposta, né renderla ovvia per esclusione.
- Testo della domanda: massimo ~200 caratteri, perché va letto su un TV.

### Formati speciali (l'utente li ama: usane qualcuno quando il tema lo permette)
- **Scelta multipla** (`choices`, 3-4 opzioni): la risposta in `answer` deve essere identica a una delle
  scelte. Ottima per etimologie, "vero o falso", quiz in cui le risposte libere sarebbero ambigue.
- **Indovina il prezzo**: domanda = prodotto, `answer` = prezzo, `rules` = tolleranza
  (es. "valida entro ±10%"), `hostNote` = intervallo esatto (es. "1,43 € - 1,75 €").
- **Indovina il personaggio / l'oggetto**: due modi, alternali nella stessa categoria.
  - *Descrizione*: una frase con 2-3 dettagli, più o meno vaga a seconda dei punti.
  - *Indizi a discesa* (il modo preferito dall'utente): una sola persona e 3-5 indizi numerati, uno per
    riga, **dal più difficile al più facile** (1. nato a… 2. ha fatto… 3. è famoso per…). Le squadre
    rispondono appena lo capiscono; l'ultimo indizio deve farlo indovinare a quasi tutti. Anche qui il
    100 ha indizi più chiari del 500.
- **Canzoni tradotte**: l'utente intende il **testo** della canzone tradotto in italiano, non il titolo.
  Non riportare però i testi (neanche tradotti: sono protetti da copyright). Racconta invece con parole
  tue, in italiano, cosa dice la canzone (la storia, l'immagine principale), senza citare versi e senza
  tradurre il titolo. Se l'utente vuole proprio i versi tradotti, lascia la domanda da completare e
  diglielo: li scrive lui.
- **Indovina la canzone**: YouTube con `audioOnly: true` e `start`/`end` sul ritornello o sull'intro
  (vedi sotto). Domanda tipo "Titolo e artista?", `rules` con cosa serve (es. "servono titolo e artista").
- **Immagine**: "che cos'è / chi è / dove si trova?" con una foto o un dettaglio.
- Regole per i giocatori in `rules`; suggerimenti per giudicare la risposta in `hostNote`.

### Domanda finale (facoltativa)
Si gioca solo quando le 25 caselle si dividono in parti uguali tra le squadre (1 o 5 squadre);
negli altri casi la domanda finale è l'ultima casella rimasta del tabellone.
Se l'utente la chiede, o se il quiz è per una serata "importante", aggiungi `final` (vedi
`FinalQuestion` in `schema.ts`): `category` (si vede prima delle puntate), `question`, `answer` e i soliti
campi facoltativi. Livello: come un 500 difficile ma "giusto", con una risposta univoca. Proponila
sempre nel riepilogo, anche se non l'hai aggiunta.

## 4. Media

Usa i media solo dove migliorano la domanda. Ogni media deve funzionare: niente link inventati.

### YouTube (canzoni, scene di film, video)
- Non inventare mai gli ID dei video. Trovali con una ricerca web e preferisci i canali ufficiali
  (artista, Vevo, casa discografica, casa di produzione).
- `start`/`end` in secondi: per le canzoni scegli 5-15 secondi riconoscibili. Se non sai con certezza
  quando parte il ritornello, usa l'inizio della canzone (salta le intro parlate dei video ufficiali)
  e scrivilo nel riepilogo, così l'utente può correggerlo.
- Per indovinare una canzone o un audio: `"audioOnly": true` (si sente ma non si vede). In `answerMedia`
  puoi rimettere lo stesso video **senza** `audioOnly`, così alla risposta si vede il video.
- Dopo aver scritto il quiz, `npm run validate -- <slug> --online` verifica ogni link YouTube e ne stampa
  il titolo. **Controlla che ogni titolo corrisponda** alla canzone o al video previsto. Se un video non
  si può incorporare, cercane un altro.

### Immagini
- Usa immagini con licenza libera da **Wikimedia Commons**. Scaricale nella cartella del quiz con un
  nome breve e senza spazi:
  ```bash
  curl -sL -A "GameNightBox/1.0 (https://github.com/Michelo1927/GameNightBox)" \
    "https://commons.wikimedia.org/wiki/Special:FilePath/<Nome_File.jpg>?width=1280" \
    -o quizzes/<slug>/<nome>.jpg
  ```
  Per gli SVG togli `?width=1280` e salva come `.svg`.
- **Guarda ogni immagine scaricata** (con lo strumento Read) per verificare che sia quella giusta, che
  non sia vuota o un errore, e che **non mostri la risposta** (didascalie, scritte, nomi).
- Aggiungi la fonte in `credits` del quiz: `"Nome_File.jpg - Autore, Licenza (Wikimedia Commons)"`.
- Per bandiere, forme e schemi semplici puoi anche disegnare tu un piccolo SVG.
- Peso: tieni ogni file sotto 1-2 MB.

### Audio e video locali
Non puoi creare o scaricare canzoni. Se l'utente vuole file mp3 suoi, metti `media` con il nome file
previsto (es. `"src": "canzone1.mp3"`) e alla fine elenca i file che deve copiare nella cartella.
In quel caso la validazione segnalerà i file mancanti: è normale finché non li aggiunge.

## 5. Scrivere i file

- Slug della cartella: minuscolo, con trattini, senza accenti (es. `halloween-2026`). Non sovrascrivere
  un quiz esistente: se lo slug esiste già, aggiungi un suffisso o chiedi.
- File: `quizzes/<slug>/quiz.json`, indentato con 2 spazi, con `title`, `description` (una riga),
  `author` (il nome dell'utente se lo conosci, altrimenti ometti), `credits` se ci sono immagini.
- Esattamente 5 categorie con 5 domande ciascuna, con `points` 100, 200, 300, 400, 500.
- Nomi delle categorie brevi (max ~22 caratteri): appaiono in maiuscolo nel tabellone.

## 6. Verificare

```bash
npm run validate -- <slug> --online
```
Correggi tutti gli errori. Gli avvisi vanno valutati.

## 7. Mostrare il quiz all'utente

Mostra un riepilogo compatto: per ogni categoria una tabella `Punti | Domanda | Risposta | Media`.
Segnala i dubbi (date incerte, tempi YouTube da controllare, file mp3 da aggiungere).
Poi chiedi se vuole modifiche (cambiare domande, difficoltà, categorie).

Aggiungi il link per provarlo in locale: `npm run dev` e poi `http://localhost:5173/#/jeopardy/<slug>/setup`.

## 8. Pubblicare (solo dopo l'ok dell'utente)

Quando l'utente approva:
```bash
git add quizzes/<slug>
git commit -m "Nuovo quiz: <titolo>"
git push
```
Il sito si aggiorna in circa 1 minuto: `https://michelo1927.github.io/GameNightBox/#/jeopardy/<slug>/setup`.
Ricorda all'utente che, se vede la versione vecchia, basta premere **Ctrl + F5**.

Attenzione: il repository è pubblico, quindi chi conosce il link può leggere le risposte. All'utente va
bene così.
