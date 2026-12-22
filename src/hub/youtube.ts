// YouTube IFrame API: loaded once, used for audio-only clips (Media) and the Musichiere player.

import { tr } from './i18n';

export interface YTPlayer {
  playVideo(): void;
  pauseVideo(): void;
  seekTo(s: number, allowSeekAhead: boolean): void;
  getCurrentTime(): number;
  cueVideoById(opts: { videoId: string; startSeconds?: number }): void;
  loadVideoById(opts: { videoId: string; startSeconds?: number }): void;
  destroy(): void;
}

declare global {
  interface Window {
    YT?: { Player: new (el: HTMLElement, opts: object) => YTPlayer; PlayerState: Record<string, number> };
    onYouTubeIframeAPIReady?: () => void;
  }
}

/** After this long (ms) without an answer, YouTube is taken as not answering. */
export const PATIENCE = 10_000;

let script: HTMLScriptElement | null = null;
let askedAt = 0;
let waiting: { resolve: () => void; reject: () => void }[] = [];

function settle(how: 'resolve' | 'reject') {
  const all = waiting;
  waiting = [];
  all.forEach((w) => w[how]());
}

/**
 * Resolves when the API is there, rejects if its script can't be loaded. It may also never answer (a network that hangs):
 * calling again after PATIENCE asks for the script once more, also for whoever was already waiting.
 */
export function loadYouTubeApi(): Promise<void> {
  if (window.YT?.Player) return Promise.resolve();
  const done = new Promise<void>((resolve, reject) => waiting.push({ resolve, reject }));
  if (script && Date.now() - askedAt < PATIENCE) return done;
  script?.remove();
  // Loaded only halfway, the API leaves a mark that would keep it from loading the rest.
  window.YT = undefined;
  window.onYouTubeIframeAPIReady = () => settle('resolve');
  const s = document.createElement('script');
  s.src = 'https://www.youtube.com/iframe_api';
  s.onerror = () => {
    if (script !== s) return;
    s.remove();
    script = null;
    settle('reject');
  };
  script = s;
  askedAt = Date.now();
  document.head.appendChild(s);
  return done;
}

/** Looks a video up via YouTube oEmbed: its title, or why it can't be played here. */
export async function checkYouTube(id: string): Promise<{ title?: string; error?: string }> {
  const res = await fetch(`https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(`https://www.youtube.com/watch?v=${id}`)}`);
  if (res.status === 401 || res.status === 403) return { error: tr('non si può incorporare in altri siti', "can't be embedded in other sites") };
  if (!res.ok) return { error: tr('video inesistente o privato', 'video missing or private') };
  const data = (await res.json()) as { title: string; author_name: string };
  return { title: `${data.title} (${data.author_name})` };
}
