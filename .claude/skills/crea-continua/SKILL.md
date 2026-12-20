---
name: crea-continua
description: Crea una nuova serie di canzoni per Continua tu! (parte una canzone famosa, tutti cantano, la musica si ferma e la squadra deve continuare il verso da sola) nel formato di questo progetto, con link YouTube veri e i secondi dello stop calcolati, e la pubblica su GitHub Pages. Usala quando l'utente chiede di creare, generare o preparare un Continua tu!, delle canzoni da continuare o un karaoke "la musica si ferma", anche indicando solo un tema.
argument-hint: "[tema: <tema>] [canzoni: N]"
---

# Crea un Continua tu!

Crei una serie di canzoni per **Continua tu!**: si vedono titolo e artista, parte la canzone da `start`, tutti
cantano insieme e a `stop` la musica si ferma. La squadra di turno canta da sola il verso che viene dopo; poi la
canzone riparte da lì e si sente se era giusto. L'host preme ✓ o ✗.

## 1. Capire la richiesta

| Cosa | Default se non indicato |
|---|---|
| Tema | grandi successi italiani e internazionali da cantare, dagli anni 80 a oggi |
| Numero di canzoni | 16 (con 2 squadre: 5 a testa più qualche riserva, se un video non parte) |
| Titolo | proponilo tu |

Fai al massimo **una** domanda di chiarimento, e solo se manca qualcosa di essenziale. Altrimenti procedi.

## 2. Leggere formato e regole

- `src/games/continua/schema.ts`: tipi e validazione (fonte di verità del formato).
- `src/games/continua/prompt.ts`: **le regole per scegliere le canzoni** (le stesse della pagina "Crea con l'IA"). Seguile tutte.
- `content/continua/*.json` e `content/musichiere/*.json`: per **non ripetere** canzoni già usate.

## 3. Scegliere le canzoni e trovare i link

- Canzoni che il pubblico sa **cantare**: ritornelli famosissimi, non pezzi da fan.
- Per ogni canzone cerca sul web il video ufficiale (meglio "Official Audio" o i canali "- Topic") e usa il link vero.
- **Non scrivere il testo delle canzoni** (niente campo `answer`): il verso giusto lo aggiunge a mano l'host
  nell'editor, se vuole vederlo sullo schermo. Senza, decide la canzone che riparte.

## 4. Scrivere il file, calcolare i secondi e verificare

File: `content/continua/<slug>.json` (slug minuscolo con trattini, senza accenti; non sovrascrivere),
indentato con 2 spazi, con `title`, `description` (una riga), `author` se lo conosci.
Metti `start` e `stop` provvisori (es. `"start": 30, "stop": 46`), poi:

```bash
npm run stops -- <slug> --write
```
Lo script prende i tempi del testo sincronizzato (lrclib.net) **solo se la canzone ha la stessa durata del video**,
e mette lo stop appena prima della prima volta che si canta il ritornello (`start` 16 secondi prima). Non scrive né
mostra le parole. Per le canzoni con ✗ cambia video (un'altra versione ufficiale, di durata uguale al disco) e
rilancia; se non si trova, togli la canzone o lascia i secondi stimati e dillo all'utente.

```bash
npm run validate -- continua/<slug> --online
```
Correggi tutti gli errori (link che non funzionano, video sbagliati) e valuta gli avvisi.

## 5. Mostrarlo all'utente

L'elenco delle canzoni (titolo, artista, `start` → `stop`) e quali secondi sono calcolati e quali stimati.
Ricordagli che può controllare uno stop nell'editor (▶ Prova lo stop, 🎯 Ferma qui) e scrivere lì il verso giusto.
Link per provarlo in locale: `npm run dev` e poi `http://localhost:5173/#/continua/<slug>/setup`.

## 6. Pubblicare (solo dopo l'ok dell'utente)

```bash
git add content/continua/<slug>.json
git commit -m "Nuovo Continua tu!: <titolo>"
git push
```
Il sito si aggiorna in circa 1 minuto: `https://michelo1927.github.io/GameNightBox/#/continua/<slug>/setup`
(se si vede la versione vecchia: **Ctrl + F5**).
