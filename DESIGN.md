# Game Night Box: progetto

Hub di giochi da serata, tutti nella stessa stanza davanti allo stesso schermo.
Il primo gioco è il Jeopardy: ricostruzione di JeopardyLabs per le serate quiz con gli amici: gioco a squadre, un host,
5 categorie × 5 domande (100 → 500), con supporto a immagini, audio e video,
e creazione dei quiz tramite Claude.

## Decisioni prese

| Tema | Scelta |
|---|---|
| Hosting | GitHub Pages (gratuito), repository pubblico, deploy automatico con GitHub Actions |
| Visibilità risposte | In chiaro nei file (non è un problema) |
| Creazione con Claude | Skill di Claude Code `/crea-quiz` dentro il repo (nessun costo API) |
| Editor manuale | Editor visuale **locale** (`npm run dev`), che salva i file nel repo |
| Media | Immagini, audio, video / YouTube |
| Import da JeopardyLabs | Non previsto per ora |
| Lingue | Italiano (predefinito) e inglese: interfaccia, prompt dell'IA e controlli. Vedi "Lingue" |

## Regole di gioco

- Si gioca a squadre; chi ha creato il quiz fa da host e gestisce il tabellone.
- Risposta corretta: la squadra **guadagna** i punti della casella.
- Risposta sbagliata: la squadra **perde** i punti della casella.
- Si gioca a turni: la squadra di turno sceglie la casella e risponde, poi tocca alla successiva.
  Le domande che avanzano dopo un numero uguale di turni per squadra (25 mod n) sono per tutti.
- L'host può sempre correggere un punteggio a mano (per regole speciali tipo "±10%" o punteggi a tempo).

## Architettura

Il sito è un **hub di giochi**: la home (`#/`) elenca i giochi, ognuno ha le sue pagine.
Giochi: Jeopardy!, Passaparola!, Catena!, Musichiere!, Top Ten!, Sbagliato!, In fila!, All'asta!, In ritardo!, Continua tu! (tutti con il punto esclamativo; vedi "Gli altri giochi" più sotto).

```
GameNightBox/
├─ quizzes/                    ← contenuti del Jeopardy: un quiz = una cartella
│  └─ halloween/
│     ├─ quiz.json
│     ├─ zucca.jpg
│     └─ thriller.mp3
├─ content/                    ← contenuti degli altri giochi: un file JSON ciascuno
│  ├─ passaparola/esempio.json
│  ├─ catena/esempio.json
│  ├─ musichiere/esempio.json
│  ├─ topten/esempio.json
│  ├─ sbagliato/esempio.json
│  └─ infila/esempio.json
├─ src/
│  ├─ App.tsx                  smista gli indirizzi: home dell'hub o pagine di un gioco
│  ├─ hub/                     ← motore comune a tutti i giochi
│  │  ├─ HubHome.tsx           home con l'elenco dei giochi
│  │  ├─ i18n.ts               lingua del sito (it/en) e tr(it, en)
│  │  ├─ games.ts              cosa deve dichiarare un gioco (nome, icona, indirizzi)
│  │  ├─ teams.ts              squadre e colori
│  │  ├─ useSaved.ts           stato salvato nel browser + Annulla
│  │  ├─ content.ts            tipi e controlli dei contenuti (li usano anche gli script)
│  │  ├─ library.ts            contenuti del sito + quelli salvati sul dispositivo, con la data
│  │  ├─ played.ts             partite segnate come già fatte (sul dispositivo)
│  │  ├─ tournament.ts  TournamentPages.tsx   torneo: stato e punti; pagine #/torneo e #/torneo/nuovo
│  │  ├─ pack.ts  PackPages.tsx  pacchetti di partite (GNB1.): pagine #/pacchetto e #/pacchetto/carica
│  │  ├─ creation.tsx          indirizzi per creare e condividere: crea, crea/codice, carica
│  │  ├─ draft.ts  share.ts    bozza del creatore; codici condivisibili (JQ1. PP1. CT1. MU1. TT1. SB1. IF1.)
│  │  ├─ buzzer.ts             prenotazione: un tasto per squadra, o decide l'host
│  │  ├─ keys.ts  text.ts  youtube.ts  sounds.ts  media.ts  nav.ts
│  │  ├─ player.ts             lettore YouTube nascosto (solo audio) di Musichiere! e Continua tu!
│  │  └─ components/           Timer, OrderWheel, Ranking, Media, TeamList, SetupPage,
│  │                           PlayHeader, ContentHome, EntryList, ClaudeCreate, CreatorPage, SharePage, ImportCode
│  └─ games/
│     ├─ index.ts              elenco dei giochi dell'hub
│     └─ jeopardy/
│        ├─ index.tsx          scheda del gioco + i suoi indirizzi
│        ├─ state.ts           regole: turni, caselle speciali, punteggi
│        ├─ pages/             Home (elenco quiz), Setup, Board
│        ├─ components/        QuestionModal, FinalModal, SpecialIntro
│        ├─ quiz/schema.ts     tipi + validazione del formato
│        ├─ creator/           "Crea un quiz" dal telefono, Claude, caricamento da codice
│        └─ editor/            editor visuale (attivo solo in locale)
│     ├─ passaparola/  catena/  musichiere/  topten/  sbagliato/  infila/
│     │  ├─ index.tsx          scheda, indirizzi, pagina elenco, setup, "Crea con l'IA"
│     │  ├─ schema.ts          formato + validazione (usata anche da scripts/validate.ts)
│     │  ├─ prompt.ts          prompt per Claude
│     │  ├─ Editor.tsx         creatore a mano (dal telefono)
│     │  ├─ state.ts           stato della partita
│     │  └─ Play.tsx           schermata di gioco
├─ scripts/validate.ts         controlla quiz e contenuti (usato da Claude e in CI)
├─ scripts/continua-stops.ts   Continua tu!: secondi di start/stop dai testi sincronizzati (npm run stops)
├─ vite-plugin-editor.ts       API locali per salvare file dall'editor (solo dev)
├─ .claude/skills/             crea-quiz, crea-passaparola, crea-catena, crea-musichiere, crea-topten, crea-sbagliato, crea-infila
└─ .github/workflows/deploy.yml
```

Regole dell'hub:

- `src/hub/` non importa mai da `src/games/`: così il motore resta riusabile da ogni gioco.
- Un gioco nuovo = una cartella `src/games/<id>/` con un `index.tsx` che esporta un `Game`
  (vedi `src/hub/games.ts`), aggiunto all'elenco in `src/games/index.ts`.
- Le pagine sono un albero, come cartelle (`src/hub/nav.ts`): hub `#/` → gioco `#/<gioco>` → partita
  `#/<gioco>/<slug>/setup` → `…/play`; accanto alle partite `#/<gioco>/crea[/…]`, `/claude`, `/carica[/<codice>]`.
  "Indietro" (i pulsanti delle pagine e quello del browser/telefono) sale sempre di una cartella: la cronologia
  del browser è tenuta uguale al percorso dall'hub alla pagina, e ogni cambio di pagina passa da `go()`.
  I pulsanti indietro non hanno l'indirizzo scritto: lo calcolano dall'albero (`parentOf`).
- Anche il Jeopardy sta nella sua cartella (`#/jeopardy/<slug>/…`, `#/jeopardy/crea`, `#/jeopardy/carica/<codice>`,
  `#/jeopardy/claude`). I vecchi indirizzi (`#/q/<slug>/…`, `#/crea`, `#/carica/<codice>`, `#/claude`) funzionano
  ancora e si spostano su quelli nuovi (`addAlias`), così link e codici già condivisi non si rompono.
- Le chiavi del `localStorage` non sono cambiate (`jeopardy-quiz:…`): partite, bozze e quiz caricati restano.
  I giochi nuovi usano `gnb:<gioco>:game:<slug>` (partita), `gnb:<gioco>:local` (creati sul dispositivo)
  e `gnb:<gioco>:draft` (bozza del creatore).
- Un contenuto del dispositivo **modificato tiene il suo slug**, così partite (anche `~<n>` e del torneo) e segno
  "giocato" restano collegati. Le partite salvano posizioni (domanda 3, lista 2…): se cambiano solo i testi vanno
  avanti, se qualcosa è aggiunto, tolto o spostato ripartono da capo con le stesse squadre e opzioni
  (`src/hub/edited.ts`; ogni gioco dice a `library()` quali sono i suoi elenchi, `lists`, e come si riparte, `restart`).
- Memoria del dispositivo piena: salvare un contenuto lancia un errore con il messaggio da mostrare. La pagina resta
  dov'è (il codice da condividere funziona lo stesso); di un pacchetto si salva quello che ci sta e si può riprovare.
- Turni (`src/hub/turns.ts`): nei giochi dove `current` è la posizione della squadra che gioca (Passaparola, Sbagliato!,
  In ritardo!, Musichiere a turno) le squadre si cambiano con `changeTeams`: il turno resta a chi sta giocando, o passa
  alla successiva che ha ancora da giocare se quella squadra è stata tolta.
- Finestre sopra la partita (`src/hub/overlay.ts`): con la classifica o una domanda aperta i tasti del gioco, le
  prenotazioni e Ctrl+Z non reagiscono (`overlayOpen()`). Nelle domande Invio preme il pulsante selezionato.
- YouTube (`src/hub/useYouTube.ts`): se non risponde entro 10 secondi, o subito se è bloccato, il lettore lo dice e
  offre "Riprova" (`YouTubeWait`); quando torna la rete riprova da solo.
- Animazioni: si muovono solo `transform` e `opacity`, che non fanno ricalcolare la pagina. Mai animare larghezze,
  altezze, ombre o filtri.
  - Un bagliore che pulsa è uno strato già disegnato (`::after`/`::before`) che appare e sparisce con `@keyframes glow`
    (`motion.css`).
  - Le barre scorrono dentro la loro guida: `fill()` per quelle a passi, `TimeBar` per quelle a tempo
    (`src/hub/components/Bar.tsx`). Gli orologi ridisegnano solo quando cambia il testo sullo schermo.
  - I coriandoli della classifica sono un canvas (`Confetti.tsx`): cadono per 7 secondi e poi si fermano.
  - La parte che gira della ruota è un disegno a sé (`SpinWheel.tsx`); il ticchettio usa l'orologio dell'animazione.
  - Jeopardy: i punteggi in basso si aggiornano quando si torna al tabellone, così un Imprevisto non si svela prima.
- Icone dei giochi: un disegno SVG per gioco in `src/games/<id>/icon.tsx` (bianco con dettagli scuri, classe `d`),
  messo sul disco lucido del colore del gioco (`IconDisk` in `src/hub/components/GameIcon.tsx`). Niente emoji.
- Tag dei giochi in home: niente testo, solo iconcine a linea in alto a destra della scheda, con la spiegazione al
  passaggio del mouse (`GAME_TAGS` in `src/hub/components/GameTags.tsx`; ogni gioco sceglie le sue in `tags`).
  Il titolo lascia loro lo spazio, così la scheda non si allunga. Si mostrano solo quelle che distinguono un gioco
  dagli altri: come si risponde (a turno, prenotandosi o entrambi), se il tempo fa parte del gioco, se si può
  rubare, se serve internet. "A squadre", "Serve un host" e "Da creare" valgono per tutti, quindi restano definiti
  ma nascosti ("A squadre" servirà quando arriverà un gioco tutti contro tutti). Le cose facoltative (il timer di
  Jeopardy e di In fila!, il finale a prenotazione di Catena) non hanno icona.
- Mini tutorial (`src/hub/components/Tutorial.tsx`): il pulsante "?" in home, nella pagina di ogni gioco e nelle
  pagine del creatore (crea, Claude, codice, carica) mostra i passi di quella pagina, illuminando i pulsanti di cui
  parlano. La prima volta l'app chiede una sola volta se si vogliono i tutorial; con "sì" ogni sezione mostra il suo
  da sola la prima volta che la si apre. Scelta e tutorial già visti stanno in `game-night:tutorial`.
  I testi sono in `src/hub/tutorials.tsx` (quelli del creatore Jeopardy in `src/games/jeopardy/creator/tutorials.tsx`).

## Lingue

Il sito è in **italiano** (predefinito) e in **inglese**.

- Scelta della lingua: la prima volta dalla lingua del browser (`it…` → italiano, tutto il resto → inglese); poi
  con l'interruttore IT/EN in alto a sinistra della home (il "?" è a destra) (`src/hub/components/LangSwitch.tsx`). La scelta sta in
  `gnb:lang`; cambiarla ricarica la pagina, perché la lingua si legge una volta sola all'avvio.
- Modulo `src/hub/i18n.ts`: `lang`, `tr(it, en)`, `ordinal`, `KEY` (Invio/Enter, Spazio/Space), `locale` per date e
  numeri, `setLang`. I testi stanno **accanto al codice**, in coppia: `tr('Avanti', 'Next')`. `tr` accetta qualsiasi
  valore (testo, JSX, liste), quindi regole e tutorial lunghi sono due blocchi `RULES_IT` / `RULES_EN`. TypeScript
  vuole sempre tutte e due le versioni: una traduzione mancante è un errore di compilazione, non un buco nel sito.
  Fuori dal browser (script, CI) la lingua è sempre l'italiano.
- Nomi dei giochi in inglese: Jeopardy!, Alphabet Wheel! (Passaparola!), Word Chain! (Catena!), Name the Song! (Musichiere!),
  Top Ten!, Wrong Answer! (Sbagliato!), In Order! (In fila!), Going Once! (All'asta!), One Behind! (In ritardo!), Finish the Line! (Continua tu!). Gli id, gli indirizzi e i
  prefissi dei codici restano quelli italiani.
- **Contenuti nascosti fino a una data**: campo facoltativo `"visibleFrom": "2026-12-31T08:00:00+01:00"` in qualsiasi
  quiz/contenuto del sito (`isVisible` in `hub/content.ts`). Fino a quell'ora non è negli elenchi e il suo link non lo apre;
  poi compare da solo, senza ripubblicare. Evita gli spoiler per caso, non è un segreto: il file resta nel repo pubblico.
  I contenuti caricati sul dispositivo (codici, pacchetti) si vedono sempre.
- **Lingua dei contenuti**: campo facoltativo `"lang"` in ogni quiz/contenuto, `"it"` o `"en"`; se manca è italiano,
  quindi si scrive solo `"lang": "en"` (`contentLang`, `langField`, `checkLang`). Le chiavi del formato restano
  italiane anche nei contenuti inglesi (`ruote`, `catene`, `liste`, `"inizia"`/`"contiene"`…).
  - Nelle pagine dei giochi si vedono tutti i contenuti: quelli nella lingua del sito vengono prima, gli altri
    hanno l'etichetta IT/EN.
  - Il creatore a mano dà a un contenuto nuovo la lingua del sito (`newLangField`) e la tiene quando lo riscrive.
  - "Crea con l'IA" in inglese usa un prompt inglese (`promptEn` in ogni `prompt.ts`, `buildPromptEn` per il
    Jeopardy) che chiede contenuti in inglese con `"lang": "en"`; se l'IA lo dimentica, lo aggiunge l'app.
- Cosa cambia con la lingua del contenuto (non del sito):
  - Passaparola: ruota di **26 lettere** A–Z per l'inglese (`LETTERS_EN`, `lettersOf`), 21 per l'italiano.
  - In fila!: i valori si leggono all'inglese ("8,849 m", "2.7 million", "44 BC") per controllare l'ordine.
  - Top Ten: oltre agli articoli italiani, anche "the/a/an" iniziali non contano nelle risposte.
- Restano solo in italiano: l'editor locale (`editor.html`, `src/games/jeopardy/editor/`), gli script
  (`npm run validate`, `npm run import`) e le skill di Claude Code.

## Gli altri giochi

Tutti si giocano su **un solo schermo** (portatile collegato alla TV, anche duplicato): l'host non deve
conoscere le risposte, le conosce l'app. Tutti hanno: squadre e ruota dell'ordine, Annulla (Ctrl+Z),
schermo intero (F), classifica finale, partita salvata nel browser, pagina "Crea con l'IA"
(prompt da copiare in una chat con un'IA a scelta, ChatGPT, Claude, Gemini…; risposta incollata e controllata dall'app, salvata sul dispositivo).

Creare e condividere funziona come nel Jeopardy, con le parti comuni in `src/hub/`:
- `#/<gioco>/crea`: creatore a mano (`Editor.tsx` del gioco dentro `CreatorPage`), bozza salvata a ogni modifica.
  `#/<gioco>/crea/nuovo` riparte da zero solo se la bozza è già stata condivisa e non più modificata.
- `#/<gioco>/crea/codice`: salva sul dispositivo (sostituendo la versione precedente) e mostra codice, link
  (`#/<gioco>/carica/<codice>`), condividi, copia, scarica file.
- `#/<gioco>/carica`: incolla codice/link o apri il file → Gioca o ✏️ Modifica. Un codice di un altro gioco
  viene riconosciuto e indirizzato alla pagina giusta.
- ✏️ su ogni contenuto (del sito o del dispositivo) lo apre nel creatore; "Crea con l'IA" può aprire la
  risposta nel creatore anche se ha errori, per correggerli a mano.
- La pagina di ogni gioco (Jeopardy compreso) elenca i contenuti con `EntryList`: due schede, "Le tue"
  (salvate sul dispositivo, bordo tratteggiato) e "Del sito"; si apre su "Le tue" se ce ne sono. Righe
  compatte su due colonne (una sul telefono), al massimo 3 righe e mezza, poi la scheda scorre da sola.
  Ogni riga ha la data: "aggiunta il" per il sito (commit che ha aggiunto il file, letto da git al build da
  `vite-plugin-dates.ts`: il deploy fa il checkout di tutta la storia) e "salvata il" per le proprie.
  ✓ segna una partita come già fatta (sul dispositivo): resta più chiara e va in fondo. In cima le più nuove.
  Senza partite proprie, "Le tue" dice solo di crearne una coi pulsanti in alto, senza ripeterli.
- `npm run import` riconosce il prefisso e scrive `content/<gioco>/<slug>.json`.

**Passaparola!** (`#/passaparola`)
- Ogni squadra gioca la sua ruota intera, una dopo l'altra, con un suo tempo (90 s - 5 min).
- 21 lettere italiane (niente J K W X Y); i Passaparola in inglese (`"lang": "en"`) hanno tutte le 26 lettere.
  Per ogni lettera la risposta "inizia" o "contiene" la lettera:
  l'app controlla da sola che sia vero, l'errore tipico di Claude.
- "Svela e giudica": la squadra risponde, l'host preme Svela (il tempo si ferma), poi ✓/✗.
  Passaparola salta la lettera senza svelarla; l'errore la chiude.
- Una ruota per squadra, con risposte diverse: il contenuto ha tante ruote quante squadre al massimo.

**Catena!** (`#/catena`)
- 8 parole legate a due a due; si vedono la prima e l'ultima, le altre solo con l'iniziale.
- Qui la risposta non si può svelare (resterebbe in gioco), quindi l'host **scrive** la risposta della
  squadra e l'app la confronta (senza accenti, un errore di battitura ammesso dalle 6 lettere in su).
  ✓/✗ restano per chi preferisce giudicare a voce.
- Giusta: 10 punti per lettera ancora nascosta e la squadra continua. Sbagliata: una lettera in più, turno alla successiva.
- Finale facoltativo: parola misteriosa con 5 indizi, prenotazione, 250 → 50 punti; chi sbaglia è fuori per quella parola.

**Musichiere!** (`#/musichiere`)
- Due modalità, scelte nel setup (cambiarla a partita iniziata la fa ricominciare, con conferma).
- **A prenotazione** (`Play.tsx`): tutte le squadre sulla stessa canzone. Colonne di caselle per squadra (5/7/10)
  che si riempiono solo con le risposte giuste: vince la prima squadra che riempie la colonna (se finiscono
  le canzoni, chi ne ha di più). Sbagliata = nessuna casella, la squadra salta il turno per quella canzone e la
  musica riparte per le altre. Clip di 10-30 s che si ferma da sola. Niente ruota: chi parte non conta.
  - Prenotazione (`hub/buzzer.ts`): un tasto per squadra (A, L, G, P, Z…) oppure decide l'host
    (numero della squadra o clic sulla colonna). Si sceglie nel setup.
- **A turno** (`TurnPlay.tsx`, stile Sarabanda): la playlist si divide alternando le canzoni (1ª alla prima squadra,
  2ª alla seconda…; quelle che avanzano da una divisione non esatta restano fuori). La ruota decide chi parte.
  - Ogni squadra ha un cronometro suo (1-4 min per tutta la lista) che scorre solo nel suo turno, mentre la
    canzone suona; la canzone non si ferma da sola.
  - Giusta (1 punto) o sbagliata: si svela il titolo, la musica può continuare, poi tocca all'altra squadra.
    Passa: la canzone torna dopo, senza svelarla, e tocca all'altra squadra. Nessuno ruba.
  - Finita la lista si riprendono le passate, in ordine, girando finché ne restano (si possono ripassare).
  - Svela (S) mostra il titolo e ferma il cronometro, per controllare la risposta (dopo non si può più passare).
  - Tempo scaduto: le canzoni ancora aperte valgono come sbagliate; le altre squadre continuano da sole.
  - Video che non parte: Salta, la squadra passa alla sua canzone successiva senza perdere tempo né turno.
  - La torre di ogni squadra mostra la sua lista (giusta, sbagliata, passata, in corso); oltre 10 canzoni
    va su due colonne, sul telefono in righe da quattro.
- Lettore YouTube nascosto (solo audio).
- I link YouTube sono il punto debole dei contenuti generati dall'IA: la pagina "Crea con l'IA" li
  controlla uno per uno (oEmbed di YouTube) e mostra il titolo vero del video, con il link modificabile.

**Top Ten!** (`#/topten`)
- Ogni lista è una classifica vera (o un elenco chiuso) di 5-10 risposte, con la fonte sotto la domanda:
  così le risposte "giuste" non sono un sondaggio inventato e nessuno può contestarle.
- Tutte le risposte valgono 10 punti, che vanno in palio e finiscono tutti alla squadra che vince la lista.
- Sfida: prenotazione (tasti o host); la prima squadra che dice una risposta del tabellone gioca la lista,
  chi sbaglia è fuori dalla sfida (se sbagliano tutte, si riparte).
- Gioco: una risposta alla volta finché il tabellone è pieno o finiscono gli errori (2/3/4, nel setup).
- Rubata: le altre squadre si prenotano, una risposta a testa; chi indovina prende tutto il palio,
  altrimenti resta a chi giocava. Con più di due squadre la sfida e la rubata sono aperte a tutte.
- L'host scrive la risposta e l'app la cerca nella lista: senza accenti e articolo iniziale, un errore di
  battitura dalle 6 lettere, più i nomi alternativi del contenuto (`also`). Una risposta già scoperta non conta come errore.
- A fine lista l'host svela le risposte mancanti (Invio = tutte, o una alla volta toccandole).

**Sbagliato!** (`#/sbagliato`)
- Domande facilissime con due risposte (`answer` vera, `other` falsa): la squadra deve dire quella falsa.
- Ogni squadra gioca da sola, con il suo tempo (1-3 min, di solito 150 s) e la sua lista di N domande (8-30, di
  solito 22), sempre le stesse e nello stesso ordine, da sbagliare tutte di fila.
  Risposta vera o troppo lenta = si riparte dalla domanda 1 della stessa lista (così si ricordano), il tempo continua.
- L'host preme ← / → per la risposta detta (le due risposte cambiano lato da una domanda all'altra), X per
  "troppo lento", Spazio per la pausa (la domanda si sfoca). Il tempo massimo per domanda lo decide l'host:
  una barra gli mostra quando sono passati i secondi scelti nel setup.
- Le liste si pescano da un mazzo mescolato comune quando la squadra parte, così le squadre hanno domande diverse
  finché ce ne sono abbastanza (poi si rimescola; mai doppioni nella stessa lista se le domande bastano).
- Punti: 10 per ogni passo della serie migliore, +1 per ogni secondo avanzato a chi arriva in fondo.

**In fila!** (`#/infila`)
- Ogni sequenza è una domanda con 4-8 carte, da mettere in fila tra due capi scritti nel contenuto
  (`first` / `last`, es. "Il più vecchio" / "Il più recente"). Nel contenuto le carte sono già nell'ordine giusto,
  ognuna con il suo valore (`value`, es. "1989"), che si vede solo alla fine. Criteri misurabili e valori veri, con la fonte.
- Se i valori sono numeri con la stessa unità ("1.281 m", "2,75 milioni", "44 a.C."), la validazione avvisa
  quando non vanno tutti in su o tutti in giù, o quando due sono uguali: è l'errore tipico di Claude.
- Le squadre giocano una sequenza a testa, a turno; si giocano tante sequenze quante ne servono per darne lo stesso
  numero a ogni squadra (le altre restano fuori). Tempo facoltativo (30/60/90 s), avviato dall'host con T.
- La squadra dice l'ordine completo; l'host tocca le carte nell'ordine detto (vanno al primo posto libero della fila,
  toccando una carta nella fila la si toglie). Disposizione in riga, da sinistra a destra.
- Punti: 10 per carta al posto giusto, +20 se è tutto giusto.
- Rubata: se l'ordine non è tutto giusto, lo schermo dice quante carte sono al posto giusto (non quali). Le altre
  squadre si prenotano (tasti o host) e cambiano l'ordine come vogliono, partendo da quello sullo schermo: tutto giusto =
  tutti i punti (10 a carta + 20); altrimenti si vede il nuovo conteggio e può provare un'altra squadra. Se nessuno ci
  riesce, la squadra di turno prende i punti delle sue carte giuste.
- Alla fine si vede l'ordine giusto con i valori: verde le carte che la squadra aveva al posto giusto, rosso le altre
  (con il posto in cui le aveva messe).

**All'asta!** (`#/asta`)
- Il contenuto è solo una lista di temi (es. "Animali della savana"): niente risposte, l'host le conta fidandosi.
  Servono temi con tante risposte possibili, facili da giudicare al volo.
- Ogni tema è un'asta a turno: le squadre dicono quante risposte sanno dare (rilancio di almeno 1) o lasciano, e chi
  lascia è fuori fino al tema dopo. Chi apre deve offrire; ad aprire è ogni volta la squadra successiva (l'ordine
  lo decide la ruota). L'asta finisce quando resta solo chi ha l'offerta più alta.
- Lo schermo mostra un numero grande: la cifra che l'host prepara con ↑ ↓ per la squadra di turno, confermata con
  Invio (L = lascia). Sotto, l'offerta più alta e di chi è. "Cambia tema" dà un altro tema e fa ripartire l'asta.
- Chi vince l'asta ha un tempo fisso, scelto nel setup (30-120 s, di solito 60), uguale per qualsiasi offerta.
  Countdown e contatore "7 / 12" grandi, affiancati; Invio per ogni risposta giusta (ripetute e non valide non si
  premono), Spazio per la pausa, "Si arrendono". Appena il contatore arriva all'offerta il tema finisce.
- Punti: 1 per tema. Ce la fa: alla squadra. Non ce la fa (tempo scaduto o resa): alla squadra che aveva fatto
  l'offerta prima di lei; se nessuno aveva rilanciato sulla prima offerta, a nessuno.
- Vince chi arriva per primo ai punti scelti nel setup (3/5/7/10, di solito 5); se i temi finiscono prima, chi ne ha di più.
  I temi escono in ordine casuale, senza ripetersi.
- Il totale delle risposte possibili non si mostra mai: il gioco sta tutto nel tema.

**In ritardo!** (`#/ritardo`, nome provvisorio)
- Domande facili di cultura generale, ognuna con una risposta cortissima (1-3 parole, numeri in cifre).
- Ogni squadra gioca da sola, con il suo tempo (60-240 s, di solito 120) e la sua lista di N domande (5-20, di solito 10),
  pescata da un mazzo mescolato comune come in Sbagliato!. Si risponde "in ritardo di una": sulla domanda k si dice
  la risposta della domanda k-1; sulla prima si dice la parola d'ordine (una parola buffa scelta dall'app, diversa
  per ogni squadra), dopo l'ultima resta da dire la sua risposta. Quindi N + 1 risposte di fila per finire.
- Risposta sbagliata = si riparte dalla domanda 1 della stessa lista (stessa parola d'ordine), il tempo continua.
- Tempo massimo per risposta facoltativo (5-15 s, spento di base): se scade è come una risposta sbagliata.
- L'host preme → (giusta), ← o X (sbagliata), Spazio (pausa). La risposta attesa sullo schermo è coperta da pallini e si
  scopre toccandola o con R (si ricopre a ogni risposta). Non è sfocata: finché è coperta non è proprio nella
  pagina, perché un testo sfocato a volte si legge per un istante. Dopo un errore il messaggio dice qual era.
- A tempo scaduto si vede fino a che domanda si è arrivati (la serie migliore + 1). Punti come Sbagliato!: 10 per
  ogni risposta della serie migliore, +1 per ogni secondo avanzato a chi arriva in fondo (opzione nel setup, accesa di base).

**Continua tu!** (`#/continua`, nome provvisorio; codice `CO1.`; ispirato al karaoke "la musica si ferma")
- Ogni canzone: titolo, artista, link YouTube, `start` (da dove parte) e `stop` (secondo, anche decimale, in cui
  la musica si ferma, appena prima del verso da cantare). `answer` facoltativo: il verso dopo lo stop, scritto a mano
  da chi crea il contenuto. Claude non scrive testi di canzoni, quindi il prompt di "Crea con l'IA" e la skill non
  lo chiedono: senza, giudica la canzone che riparte. Con, prima del controllo si vedono le caselle vuote delle parole
  (lunghe come le parole) e dopo il verso parola per parola.
- A turno, una canzone per squadra (turno k = canzone k del contenuto, quindi le squadre si alternano sulla lista);
  canzoni per squadra 3-15 (di solito 5), le canzoni che avanzano sono riserve per un video che non parte (Salta).
  Titolo e artista si vedono subito: non si indovina la canzone, si canta.
- Via → la canzone suona da `start` e si ferma da sola a `stop` (`playFrom` di `hub/player.ts`, controllo ogni 30 ms)
  → "Continua tu!": la squadra canta senza musica → "Ascolta come continua" fa ripartire la canzone da `stop` per
  12 secondi → l'host preme Giusto (1 punto) o Sbagliato (schermo bagnato, "SPLASH!"). Sbagliato si può premere anche
  prima di ascoltare (la canzone riparte lo stesso). Nessuno ruba.
- Jolly "Riascolta" (0-3 per squadra, di solito 1): gli ultimi 8 secondi prima dello stop, di nuovo.
- La fase (ascolto, canto, controllo) non si salva: ricaricando, la canzone di turno riparte da capo.
- Editor: per ogni canzone un piccolo lettore con ▶ Ascolta, ⏮ Parti da qui, 🎯 Ferma qui (prende il secondo del
  lettore), ▶ Prova lo stop (gli ultimi 6 secondi fino allo stop), ▶ Dopo lo stop.
- I secondi scritti da un'IA sono stime: `npm run stops -- <slug> --write` li calcola dai testi sincronizzati di
  lrclib.net, solo se la canzone ha la stessa durata del video (±2,5 s): stop 0,3 s prima della prima volta che si
  canta la riga più ripetuta di 4-10 parole (il ritornello), start 16 s prima. Non scrive né mostra le parole.

- I quiz vengono caricati in fase di build (`import.meta.glob`): basta aggiungere una
  cartella in `quizzes/` e il quiz compare in home.
- Lo stato della partita (squadre, punteggi, caselle giocate) è salvato nel `localStorage`:
  ricaricando la pagina non si perde nulla. C'è un pulsante "Nuova partita".
- **Più partite sullo stesso contenuto** (fuori dal torneo): nella preparazione, sopra le squadre, la riga "Partita 1 ·
  Partita 2 · ＋ Nuova partita" (`components/GameSlots.tsx`, anche nella preparazione di Jeopardy!), con i nomi delle
  squadre; ognuna ha squadre e punti suoi e si elimina con ✕ (la Partita 1 no: si azzera). Le altre partite hanno
  l'indirizzo `#/<gioco>/<slug>~<n>/setup` e `/play` (n = 2, 3…) e il salvataggio con `~<n>` in fondo alla chiave
  (`slotOfPage`, `withSlot` e `gameKey` in `hub/content.ts`). `App.tsx` passa al gioco l'indirizzo senza `~<n>` e
  ridisegna da zero per ogni partita; `nav.ts` tiene il `~<n>` negli spostamenti che il gioco fa da solo. "In corso"
  nell'elenco dei contenuti vale se una qualsiasi delle partite è iniziata; togliere un contenuto toglie tutte le partite.

## Torneo (`#/torneo`)

- Dalla home (riquadro sopra i giochi): **Nuovo torneo** = squadre (una volta sola) + giochi da mettere nella ruota
  (almeno 2 e 2). Il torneo è salvato sul dispositivo (`gnb:torneo`), uno alla volta, e si riprende dalla home.
- Pagina del torneo: a sinistra titolo, classifica generale (più piccola con più di 4 squadre, su due colonne con più di 6)
  e i pulsanti "Nomi e colori" / "Finisci il torneo"; a destra il prossimo passo (ruota, gioco scelto, vincitore con
  "Nuovo torneo"). I giochi fatti, a riquadri due per riga, stanno sotto la classifica durante il torneo e sotto il
  vincitore alla fine. Quelli da giocare sono solo nella ruota.
  La ruota (la stessa che sceglie chi inizia, `components/SpinWheel.tsx`) pesca solo tra i giochi rimasti; il gioco
  uscito si può rimettere nella ruota finché non è iniziato. Un gioco si può mettere più volte (− ×n +, fino a 5):
  `games` lo contiene ripetuto, uno spicchio per volta, e ogni partita giocata ne toglie uno (`remaining`).
- I giochi del torneo hanno indirizzi loro, sotto il torneo: `#/torneo/<gioco>` (scelta del contenuto, con l'avviso
  "Torneo: scegli con che cosa giocare"), `#/torneo/<gioco>/<slug>/setup` e `/play`. Sono le stesse pagine del gioco
  (`App.tsx` passa al gioco l'indirizzo senza `torneo`), ma con un **salvataggio separato** (`gnb:<gioco>:torneo:<slug>`,
  Jeopardy! `jeopardy-quiz:torneo:<slug>`, vedi `gameKey`): lo stesso contenuto aperto fuori dal torneo è una partita
  normale, con le sue squadre, e non tocca quella del torneo. Gli spostamenti che i giochi fanno da soli
  (`go('/<gioco>/<slug>/play')`, i link ai contenuti) restano nel torneo: `nav.ts` aggiunge il prefisso.
- Aprendo la preparazione di un contenuto per il torneo la partita del torneo riparte da zero con le squadre del
  torneo, che lì sono bloccate (niente aggiunte o tolte; nomi e colori si cambiano dalla pagina del torneo). Da
  "Inizia la partita" quel contenuto è del torneo e si riprende dalla pagina del torneo.
- Punti torneo da ogni gioco, dal piazzamento nella classifica finale: ultimo 0, uno in più per ogni posto sopra
  (2 squadre: 1 · 0; 3 squadre: 2 · 1 · 0); a pari merito stessi punti. Si assegnano col pulsante "Torna al torneo e
  assegna i punti" nella classifica finale del gioco (solo a partita finita).
- I giochi non sanno niente del torneo: passa tutto da `SetupPage` (e la preparazione di Jeopardy!), `Ranking`,
  `ContentHome` e la home di Jeopardy!, con i pezzi in `components/TournamentParts.tsx`.
- "Finisci il torneo" chiude prima della fine: contano i giochi finiti.

## Pacchetti di partite (`#/pacchetto`)

Per chi prepara le partite a qualcun altro (es. il mod di uno streamer): tante partite, anche di giochi diversi, in **un
solo file**. Si entra dal riquadro del torneo in home ("🎁 Pacchetto di partite: Prepara / 📥 Carica").

- **Prepara** (`#/pacchetto`, `hub/PackPages.tsx`): titolo, autore, tema e pubblico comuni; poi le partite, una riga
  ciascuna. "＋" su un gioco aggiunge una partita da fare con l'IA (anche più volte lo stesso gioco); sotto si può
  aggiungere una partita già pronta (del sito o del dispositivo). Ogni riga ha i campi del suo gioco (tema e pubblico
  vuoti = quelli del pacchetto), **il suo prompt** da copiare in una chat nuova, la risposta da incollare, gli errori con
  la richiesta di correzione e l'anteprima (i link di Musichiere si controllano come in "Crea con l'IA"). Quando una
  partita è a posto si apre la prossima da fare. Se nel pacchetto ci sono già partite dello stesso gioco, il prompt chiede
  all'IA di non ripetere quello che hanno usato (categorie, temi, parole… `used` di ogni gioco). La bozza sta in
  `gnb:pacchetto:draft`. Con tutte le partite ✓: 💾 scarica `<titolo>.txt` (o condividi il file, o copia il codice).
- **Formato** (`hub/pack.ts`): `GNB1.` + JSON compresso come gli altri codici,
  `{ title, author?, items: [{ game, data } | { game, site }] }`. `site` è lo slug di un contenuto del sito (che può avere
  file suoi, come le foto di un quiz): non si copia, lo si cerca sul sito di chi carica. Un codice di un solo gioco
  incollato qui vale come pacchetto di una partita; un pacchetto incollato nella pagina "Carica" di un gioco dice dove aprirlo.
- **Carica** (`#/pacchetto/carica[/<codice>]`): apri il file (o incolla il codice) → elenco con ✓/❌ → "📥 Carica tutto"
  salva ogni partita nel suo gioco (tra "Le tue"; lo stesso contenuto caricato due volte non si duplica) → "🏆 Inizia il
  torneo" apre "Nuovo torneo" con i giochi del pacchetto già nella ruota (`gnb:torneo:pacchetto`, modificabili) e un
  avviso con "Non usare il pacchetto"; le squadre le sceglie chi gioca.
- **Nel torneo**: il torneo ricorda i contenuti del pacchetto per gioco (`contents`). Quando la ruota sceglie un gioco
  (`pickFor`), prende il primo contenuto non ancora giocato e va dritto a "Prepara la partita" (`preset`: alla prima
  apertura la partita riparte da zero con le squadre del torneo); "Scegli un altro contenuto" resta possibile.
- Ogni gioco descrive i suoi contenuti in `Game.content` (`hub/games.ts`): il modulo IA (`ai`: campi, prompt,
  controllo, anteprima, lo stesso della sua pagina "Crea con l'IA"), titolo, riassunto, salvataggio, elenco e `used`.
- `npm run import -- <file del pacchetto>` salva nel repo ogni partita del pacchetto (quelle del sito ci sono già).

## Formato del quiz (`quiz.json`)

```jsonc
{
  "title": "Halloween",
  "description": "Quiz per la serata del 31",
  "author": "Michele",
  "categories": [
    {
      "name": "INDOVINA LA CANZONE",
      "questions": [
        {
          "points": 100,
          "question": "Di chi è questa canzone?",
          "media": { "type": "audio", "src": "thriller.mp3", "start": 0, "end": 3 },
          "answer": "Thriller - Michael Jackson",
          "rules": "Max 3 secondi di ascolto"
        },
        {
          "points": 200,
          "question": "Che film è?",
          "media": { "type": "youtube", "src": "https://youtu.be/XXXX", "start": 42, "end": 50 },
          "answer": "Shining"
        },
        {
          "points": 300,
          "question": "Da dove deriva la parola \"ciao\"?",
          "choices": ["Dal greco", "Dal tardo latino sclavus", "Dal francese", "Dal longobardo"],
          "answer": "Dal tardo latino sclavus",
          "answerMedia": { "type": "image", "src": "schiavo.jpg" }
        }
        // ... fino a 500
      ]
    }
    // ... 5 categorie
  ]
}
```

Campi della domanda:

| Campo | Obbligatorio | Note |
|---|---|---|
| `points` | sì | 100, 200, 300, 400, 500 |
| `question` | sì* | testo della domanda (*può essere vuoto se c'è `media`) |
| `answer` | sì | testo della risposta |
| `media` | no | media mostrato con la domanda |
| `answerMedia` | no | media mostrato quando si svela la risposta |
| `choices` | no | opzioni per la scelta multipla |
| `rules` | no | regole visibili a tutti insieme alla domanda (es. "servono titolo e artista") |
| `hostNote` | no | nota privata per l'host: compare **solo dopo** aver mostrato la risposta |

Domanda finale facoltativa, a livello del quiz (accanto a `categories`):

```jsonc
"final": {
  "category": "Storia d'Italia",       // si vede prima delle puntate
  "question": "…", "answer": "…",      // più media, answerMedia, rules, hostNote come le altre domande
}
```

Tipi di `media`: `image`, `audio`, `video` (file locale), `youtube` (link).
`start`/`end` in secondi sono facoltativi (per audio, video e YouTube).

> Limiti di GitHub: file < 100 MB, meglio se pochi MB. Per gli audio meglio clip mp3 brevi;
> per i video meglio YouTube.

## Flusso di gioco (schermo TV/proiettore)

1. **Home**: scegli il quiz.
2. **Setup**: aggiungi le squadre (nome e colore), opzioni (durata del timer, quante caselle
   speciali di ogni tipo, 0-5). Prima del tabellone, una ruota della fortuna estrae l'ordine dei turni una
   squadra alla volta (si può saltare e tenere l'ordine della lista, modificabile con ▲ ▼). Compare solo a
   partita nuova con almeno due squadre.
3. **Tabellone**: 5 colonne con le categorie, caselle 100–500, punteggi delle squadre in basso.
4. **Domanda** (click sulla casella): testo e media a schermo intero.
   - `Spazio`: svela la risposta.
   - Per ogni squadra ci sono i bottoni ✅ (+punti) e ❌ (−punti).
   - `T`: timer (tick negli ultimi 5 secondi, suono alla fine).
   - `Esc`: chiude; la casella diventa "giocata" (si può riaprire).
   - **Caselle speciali** (scelte a caso a inizio partita, salvate nello stato in `specials`): valgono
     solo se le apre la squadra di turno, che viene salvata in `by`. 🥷 Furto: con risposta giusta la
     squadra sceglie a chi rubare i punti. 🎯 Passa la mano: la squadra può passare la domanda; chi la
     riceve non perde punti, se sbaglia i punti vanno a chi l'ha passata. 🎁 Imprevisto: una carta
     pescata all'apertura (con i punti già calcolati) cambia i punteggi, poi la domanda si gioca come
     sempre e i suoi punti si sommano a quelli della carta (all'inizio la carta sostituiva la domanda,
     ma così si perdeva una domanda del quiz).
     Il vecchio Raddoppio è stato tolto perché troppo forte (si poteva puntare tutto su una domanda
     facile); le sue puntate restano lette solo per le partite salvate prima.
5. **Domanda finale**, quando tutte le squadre hanno avuto lo stesso numero di turni: è l'ultima
   casella avanzata (se 25 non è divisibile per il numero di squadre; le altre avanzate sono per
   tutti), altrimenti la `final` del quiz, se c'è. Puntate inserite dall'host, poi domanda e ✓/✗.
6. **Fine**: schermata del vincitore con coriandoli e classifica.

Sempre disponibili: **Annulla** (Ctrl+Z, ultime 50 azioni, solo in memoria), schermo intero (F),
suoni sintetizzati con Web Audio (nessun file, 🔇 per spegnerli, scelta salvata nel browser).
La pagina `#/jeopardy/claude` costruisce un prompt per una chat con un'IA (link a ChatGPT, Claude, Gemini) e carica il JSON che risponde.

## Editor locale

- Si avvia con `npm run dev` e si apre `/editor.html` (pagina separata dal gioco, non pubblicata).
- Crea un nuovo quiz o ne modifica uno esistente con una griglia identica al tabellone.
- Ogni casella ha un form: testo, risposta, scelte, nota, e media con drag & drop o incolla.
- Il plugin `vite-plugin-editor.ts` (attivo **solo in sviluppo**) scrive `quiz.json` e i media nella
  cartella del quiz. È una pagina a sé perché non importa l'elenco dei quiz: così il ricaricamento
  automatico che parte quando salvi o carichi un file non resetta l'editor.
- Pulsanti "Anteprima" (singola domanda) e "Prova" (quiz salvato).
- Per pubblicare: `git commit` + `git push` (oppure lo fa Claude).

## Crea quiz da telefono e codice condivisibile

- Pagina `#/jeopardy/crea` sul sito pubblicato, pensata per il telefono: una domanda per schermata, bozza salvata
  in `localStorage`, foto ridimensionate (480px JPEG) e incorporate come `data:` URL.
- "Genera il codice": `JQ1.` + base64url del JSON compresso (deflate). Condivisibile come testo, link
  (`#/jeopardy/carica/<codice>`) o file `.txt` (quando le foto lo rendono troppo lungo per un messaggio).
- Generare il codice salva anche il quiz tra quelli del dispositivo (al posto della sua versione
  precedente, con lo stesso indirizzo) e segna la bozza come finita: "Crea un quiz" dalla home (`#/jeopardy/crea/nuovo`) riparte da zero
  solo se la bozza è finita e non è stata più modificata. "✏️ Modifica" su un quiz caricato lo riporta
  nel creatore.
- `#/jeopardy/carica`: incolla codice/link o apri file → il quiz viene salvato nel browser (`localStorage`) e
  compare in home tra "Caricati su questo dispositivo".
- `npm run import -- <file|codice|link>` salva un quiz condiviso in `quizzes/` estraendo le foto.

## Skill Claude: `/crea-quiz`

Due modalità:

- **Tutto a Claude**: `/crea-quiz tema: Natale in famiglia`.
  Claude sceglie 5 categorie varie e scrive 25 domande.
- **Categorie tue**: `/crea-quiz categorie: Musica anni 80, Pokémon, Geografia, Cucina, Film Disney`.
  Claude scrive solo le domande.

Opzioni facoltative nel prompt: pubblico (es. "amici 25–30 anni"), lingua, tipi di domanda
da includere (immagini, canzoni, scelta multipla), domande da evitare.

Cosa fa la skill:
1. Legge lo schema del formato e alcuni quiz di esempio dal repo.
2. Scrive le domande con difficoltà crescente. Linee guida per la scala:
   - 100: la sa quasi chiunque;
   - 300: serve conoscere un po' l'argomento;
   - 500: per esperti o dettagli poco noti.
3. Verifica i fatti e preferisce risposte univoche e brevi.
4. Facoltativo: cerca immagini con licenza libera (Wikimedia Commons), le scarica nella
   cartella del quiz e cita la fonte in `credits`. Per l'audio inserisce dei segnaposto
   e chiede a te i file mp3, oppure usa un link YouTube con il tempo di inizio.
5. Lancia `npm run validate`, ti mostra un riepilogo del tabellone e, se approvi, fa
   commit e push. Il quiz è online in circa 1 minuto.

## Fasi di sviluppo

1. **Base**: progetto Vite + React + TS, schema, validatore, un quiz di esempio.
2. **Gioco**: home, setup squadre, tabellone, finestra domanda, punteggi, salvataggio partita.
3. **Media**: immagini, audio con start/end, video, YouTube.
4. **Deploy**: repository GitHub + GitHub Actions + Pages.
5. **Skill Claude** `/crea-quiz` + documentazione d'uso nel README.
6. **Editor locale**.
