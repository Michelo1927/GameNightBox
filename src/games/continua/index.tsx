import { library } from '../../hub/library';
import icon from './icon';
import { creationRoute, type Creation } from '../../hub/creation';
import { startDraft } from '../../hub/draft';
import type { AiSpec, Game } from '../../hub/games';
import { go } from '../../hub/nav';
import ClaudeCreate from '../../hub/components/ClaudeCreate';
import ContentHome from '../../hub/components/ContentHome';
import SetupPage, { Choice } from '../../hub/components/SetupPage';
import Editor, { clean, normalize } from './Editor';
import Play from './Play';
import Preview from './Preview';
import { prompt } from './prompt';
import { validateContinua, type ContinuaSet } from './schema';
import { JOLLY, newGame, PER_TEAM, perTeamOf, REPLAY_SECONDS, useContinua } from './state';
import './continua.css';
import { tr } from '../../hub/i18n';

const lib = library<ContinuaSet>('continua', import.meta.glob('/content/continua/*.json', { eager: true, import: 'default' }), validateContinua);

const ai: AiSpec<ContinuaSet> = {
  fields: [
    { key: 'topic', label: tr('Tema', 'Theme'), placeholder: tr('Es. Sanremo, anni 90, cartoni animati, rock…', 'E.g. the 90s, cartoons, rock, musicals…') },
    { key: 'songs', label: tr('Quante canzoni', 'How many songs'), type: 'number', options: [10, 16, 20, 30] },
    { key: 'audience', label: tr('Chi gioca (facoltativo)', 'Who is playing (optional)'), placeholder: tr('Es. amici sui 30 anni', 'E.g. friends around 30') },
  ],
  initial: { topic: '', songs: 16, audience: '' },
  prompt,
  validate: validateContinua,
  preview: (d, update) => <Preview data={d} update={update} />,
};

const creation: Creation<ContinuaSet> = {
  game: 'continua',
  a: tr('un Continua tu!', 'a Finish the Line!'),
  prefix: 'CO1.',
  lib,
  validate: validateContinua,
  summary: (d) => tr(`${d.songs.length} canzoni`, `${d.songs.length} songs`),
  clean,
  Editor,
};

/** The name is provisional: change it here (and in the texts that say it) when it's decided. */
const NAME = tr('Continua tu!', 'Finish the Line!');

const RULES = tr(
  <ul>
    <li>A turno, una canzone per squadra. Si vedono titolo e artista, parte la canzone e <b>tutti cantano insieme</b>.</li>
    <li>A un certo punto la musica <b>si ferma</b>: la squadra di turno deve continuare da sola il verso, senza musica.</li>
    <li>Poi la canzone riparte da lì e si sente se era giusto (se il contenuto ha il verso scritto, compare anche sullo schermo). L'host decide: giusto = 1 punto, sbagliato = <b>splash!</b></li>
    <li>Ogni squadra ha un jolly <b>Riascolta</b> (si sceglie nel setup): fa sentire di nuovo gli ultimi {REPLAY_SECONDS} secondi prima dello stop.</li>
    <li>Nessuno ruba. Vince chi ha più punti alla fine dei giri.</li>
  </ul>,
  <ul>
    <li>Teams take turns, one song each. Title and artist are on screen, the song starts and <b>everyone sings along</b>.</li>
    <li>At some point the music <b>stops</b>: the team whose turn it is must carry on the line on its own, without music.</li>
    <li>Then the song starts again from there and everyone hears if it was right (if the content has the line written, it shows on screen too). The host decides: right = 1 point, wrong = <b>splash!</b></li>
    <li>Each team has a <b>Replay</b> jolly (chosen in the setup): it plays the last {REPLAY_SECONDS} seconds before the stop again.</li>
    <li>No steals. Whoever has the most points after the rounds wins.</li>
  </ul>,
);

function Setup({ slug, data }: { slug: string; data: ContinuaSet }) {
  const total = data.songs.length;
  const { game, setGame } = useContinua(slug, total);
  const each = perTeamOf(game, total);
  const max = Math.floor(total / game.teams.length);
  const options = PER_TEAM.filter((n) => n <= max);
  return (
    <SetupPage
      back="#/continua"
      backLabel={tr('← Tutti i Continua tu!', '← All Finish the Line! sets')}
      title={data.title}
      description={data.description}
      teams={game.teams}
      setTeams={(fn) => setGame((g) => ({ ...g, teams: fn(g.teams) }))}
      started={game.started}
      blocked={max < 1 ? tr(`Servono almeno ${game.teams.length} canzoni, una per squadra.`, `At least ${game.teams.length} songs are needed, one per team.`) : undefined}
      onPlay={() => go(`/continua/${slug}/play`)}
      onRestart={() => setGame((g) => newGame(g.teams.map((t) => ({ ...t, adjust: 0 })), { perTeam: g.perTeam, jolly: g.jolly }))}
    >
      {options.length > 0 && (
        <Choice
          label={tr('🎤 Canzoni per squadra', '🎤 Songs per team')}
          value={Math.min(game.perTeam, options[options.length - 1])}
          options={options.map((n) => ({ value: n, label: String(n) }))}
          onChange={(perTeam) => setGame((g) => ({ ...g, perTeam }))}
        />
      )}
      <Choice
        label={tr('🔁 Riascolta per squadra', '🔁 Replays per team')}
        value={game.jolly}
        options={JOLLY.map((n) => ({ value: n, label: n ? String(n) : tr('Nessuno', 'None') }))}
        onChange={(jolly) => setGame((g) => ({ ...g, jolly }))}
      />
      <p className="muted">
        🎵{' '}
        {tr(
          `${total} canzoni: ${each} a testa${total > each * game.teams.length ? ` (le altre ${total - each * game.teams.length} sono di riserva, se un video non parte)` : ''}. Serve internet (le canzoni arrivano da YouTube).`,
          `${total} songs: ${each} each${total > each * game.teams.length ? ` (the other ${total - each * game.teams.length} are spares, if a video won't start)` : ''}. Needs internet (the songs come from YouTube).`,
        )}
      </p>
    </SetupPage>
  );
}

const continua: Game = {
  id: 'continua',
  name: NAME,
  icon,
  tagline: tr('La musica si ferma, voi no: continuate il verso o vi bagnate.', "The music stops, you don't: finish the line or get soaked."),
  tags: ['turno', 'internet'],
  href: '#/continua',
  content: {
    ai,
    title: (d: ContinuaSet) => d.title,
    summary: creation.summary,
    save: (d: ContinuaSet) => lib.saveLocal(d),
    all: lib.all,
    used: (d: ContinuaSet) => d.songs.map((s) => `${s.title} (${s.artist})`),
  },
  route(parts) {
    const [section, slug, view] = parts;
    if (section !== 'continua') return null;
    const made = creationRoute(creation, parts);
    if (made) return made;
    if (slug === 'claude')
      return (
        <ClaudeCreate<ContinuaSet>
          back="#/continua"
          title={tr("Continua tu! con l'IA", 'Finish the Line! with AI')}
          intro={tr(
            <>
              Scegli tema e numero di canzoni, copia il prompt e incollalo nella tua IA (<b>ChatGPT, Claude, Gemini…</b>). Poi incolla qui la risposta:
              l'app controlla ogni link YouTube. I secondi in cui si ferma la musica sono una stima dell'IA: sistemali con <b>Modifica</b>, ascoltando.
            </>,
            <>
              Choose a theme and the number of songs, copy the prompt and paste it into your AI (<b>ChatGPT, Claude, Gemini…</b>). Then paste the
              answer here: the app checks every YouTube link. The seconds where the music stops are the AI's guess: fix them with <b>Edit</b>, by ear.
            </>,
          )}
          {...ai}
          onPlay={(d) => go(`/continua/${lib.saveLocal(d)}/setup`)}
          onEdit={async (d) => (await startDraft('continua', normalize(d))) && go('/continua/crea')}
        />
      );
    const loaded = slug ? lib.find(decodeURIComponent(slug)) : undefined;
    if (!loaded || loaded.errors.length)
      return (
        <ContentHome<ContinuaSet>
          game="continua"
          name={NAME}
          icon={icon}
          intro={tr('Cantate insieme finché la musica si ferma: poi tocca a voi continuare il verso.', 'Sing along until the music stops: then it is up to you to finish the line.')}
          rules={RULES}
          items={lib.all}
          onRemove={lib.removeLocal}
          title={(d) => d.title}
          description={(d) => d.description}
          tags={(d) => [tr(`${d.songs?.length ?? 0} canzoni`, `${d.songs?.length ?? 0} songs`)]}
        />
      );
    if (view === 'play') return <Play key={loaded.slug} loaded={loaded} />;
    return <Setup key={loaded.slug} slug={loaded.slug} data={loaded.data} />;
  },
};

export default continua;
