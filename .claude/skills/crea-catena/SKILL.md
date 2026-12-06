---
name: crea-catena
description: Crea una nuova serie di catene di parole (8 parole legate a due a due, stile Reazione a catena) con finale facoltativo, nel formato di questo progetto, e la pubblica su GitHub Pages. Usala quando l'utente chiede di creare, generare o preparare delle catene o una partita di Catena, anche indicando solo un tema.
argument-hint: "[tema: <tema>] [catene: N] [finale: sì/no] [livello: facile|medio|medio-difficile|difficile]"
---

# Crea catene

Crei una partita di **Catena** per le serate a squadre dell'utente: ogni catena ha 8 parole, ognuna legata
alla successiva (pane → burro → arachidi…); si vedono la prima e l'ultima, le squadre scoprono le altre.
L'host scrive la risposta e l'app la confronta, quindi ogni parola deve essere **una sola parola** e il
legame deve essere riconoscibile da tutti.

## 1. Capire la richiesta

| Cosa | Default se non indicato |
|---|---|
| Tema | parole ed espressioni della lingua italiana di tutti i giorni |
| Numero di catene | 6 |
| Finale | sì, 2 parole finali con 5 indizi ciascuna |
| Livello | `medio-difficile`; per gli altri livelli segui `LEVEL_IT` in `src/games/catena/prompt.ts` |
| Titolo | proponilo tu |

Fai al massimo **una** domanda di chiarimento, e solo se manca qualcosa di essenziale. Altrimenti procedi.

## 2. Leggere formato e regole

- `src/games/catena/schema.ts`: tipi e validazione (fonte di verità del formato).
- `src/games/catena/prompt.ts`: **le regole per costruire catene e finali** (le stesse della pagina
  "Crea con l'IA"). Seguile tutte.
- `content/catena/*.json`: per **non ripetere** catene o parole finali già usate.

## 3. Scrivere

- 8 parole per catena, solo lettere (niente spazi, apostrofi o trattini), nessuna ripetuta nella catena.
- `links`: 7 spiegazioni brevi, una per passaggio (es. "pane e burro"): si mostrano a catena finita.
- Finale: `answer` di una sola parola, 5 `clues` dal più difficile al più facile, nessun indizio contiene la risposta.
- Rileggi ogni passaggio: due parole vicine devono formare un'espressione o un legame che un italiano,
  quando lo vede scritto, riconosce subito.

### Livello
**L'utente trova le catene troppo facili.** Quelle di `content/catena/torneo-5-dicembre.json` (torneo del
5 dicembre 2026) sono il livello da superare: ogni parola era la prima che viene in mente (classe operaia →
ape → regina → madre, croce rossa, frutta secca, acqua passata).
- Livello **medio-difficile**: legami veri e riconoscibili, ma non i più ovvi; al massimo uno "scontato"
  per catena.
- Scegli parole con tante continuazioni possibili, cambia significato alla stessa parola tra un legame e
  l'altro (banco di scuola → banco di nebbia), usa modi di dire, proverbi, titoli famosi, parole composte.
- Finale: il primo indizio da solo non deve bastare; la difficoltà scende piano fino al quinto.
- Prima di mostrarle, per ogni parola chiediti: "partendo dalla parola accanto, è la prima che verrebbe in
  mente?". Se lo è quasi sempre, la catena è troppo facile: cambiala.

## 4. Scrivere il file e verificare

File: `content/catena/<slug>.json` (slug minuscolo con trattini, senza accenti; non sovrascrivere),
indentato con 2 spazi, con `title`, `description` (una riga), `author` se lo conosci.

```bash
npm run validate -- catena/<slug>
```
Correggi tutti gli errori e valuta gli avvisi.

## 5. Mostrarlo all'utente

Ogni catena su una riga (`pane → burro → …`, con i legami), poi le parole finali con i loro indizi.
Link per provarla in locale: `npm run dev` e poi `http://localhost:5173/#/catena/<slug>/setup`.

## 6. Pubblicare (solo dopo l'ok dell'utente)

```bash
git add content/catena/<slug>.json
git commit -m "Nuove catene: <titolo>"
git push
```
Il sito si aggiorna in circa 1 minuto: `https://michelo1927.github.io/GameNightBox/#/catena/<slug>/setup`
(se si vede la versione vecchia: **Ctrl + F5**). Il repository è pubblico: chi conosce il link può leggere le risposte.
