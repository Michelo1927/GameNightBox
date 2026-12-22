import type { YouTubeState } from '../useYouTube';
import { tr } from '../i18n';

/** While the YouTube player isn't ready: that it is loading, or that YouTube doesn't answer, with a button to try again. */
export default function YouTubeWait({ state, retry }: { state: YouTubeState; retry: () => void }) {
  if (state === 'ready') return null;
  if (state === 'loading') return <p className="muted">{tr('Carico il lettore YouTube…', 'Loading the YouTube player…')}</p>;
  return (
    <div className="yt-wait">
      <p className="cr-error">
        ⚠️ {tr('YouTube non risponde: controlla internet, o se qualcosa nel browser lo blocca.', "YouTube isn't answering: check the internet, or whether something in the browser blocks it.")}
      </p>
      <button className="btn" onClick={retry}>↻ {tr('Riprova', 'Try again')}</button>
    </div>
  );
}
