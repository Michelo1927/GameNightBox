import { useEffect, useState } from 'react';
import { youtubeId } from '../media';
import { checkYouTube } from '../youtube';
import { tr } from '../i18n';

export type Check = { title?: string; error?: string } | 'loading';

/** Looks up every link on YouTube (once each) and returns what was found, by video id. */
export function useYouTubeChecks(links: string[]) {
  const [checks, setChecks] = useState<Record<string, Check>>({});
  useEffect(() => {
    const ids = [...new Set(links.map((l) => youtubeId(l.trim())).filter((id): id is string => !!id && !checks[id]))];
    if (!ids.length) return;
    setChecks((c) => ({ ...c, ...Object.fromEntries(ids.map((id) => [id, 'loading' as const])) }));
    for (const id of ids)
      checkYouTube(id)
        .then((r) => setChecks((c) => ({ ...c, [id]: r })))
        .catch(() => setChecks((c) => ({ ...c, [id]: { error: tr('non riesco a controllarlo (sei offline?)', "can't check it (are you offline?)") } })));
  }, [links, checks]);
  return (link: string): Check | undefined => {
    const id = youtubeId(link.trim());
    return id ? checks[id] : { error: tr('link non valido', 'link not valid') };
  };
}

/** One line under a link: the real video title, or what is wrong. */
export function CheckLine({ check }: { check: Check | undefined }) {
  return (
    <div className="cr-hint">
      {check === 'loading' || !check ? tr('controllo…', 'checking…') : check.error ? <span className="flash-ko">✗ {check.error}</span> : <span>▶ {check.title}</span>}
    </div>
  );
}
