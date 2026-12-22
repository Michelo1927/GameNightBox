import { useCallback, useEffect, useRef, useState, type DependencyList } from 'react';
import { loadYouTubeApi, PATIENCE, type YTPlayer } from './youtube';

/** failed: YouTube didn't answer (no network, or something blocks it). It can still turn ready later, if it was only slow. */
export type YouTubeState = 'loading' | 'ready' | 'failed';

interface Events {
  onStateChange?: (e: { data: number }) => void;
  onError?: (e: { data: number }) => void;
}

/**
 * A YouTube player inside `host`, made again when `deps` change. `player` is null until it is ready to take orders.
 * When YouTube doesn't answer the state is "failed": `retry` starts over, and so does the network coming back.
 */
export function useYouTube(options: () => { events: Events } & Record<string, unknown>, deps: DependencyList) {
  const host = useRef<HTMLDivElement>(null);
  const player = useRef<YTPlayer | null>(null);
  const [state, setState] = useState<YouTubeState>('loading');
  const [attempt, setAttempt] = useState(0);
  const retry = useCallback(() => setAttempt((n) => n + 1), []);

  useEffect(() => {
    let cancelled = false;
    let made: YTPlayer | undefined;
    const box = host.current;
    setState('loading');
    const fail = () => !cancelled && setState('failed');
    const timer = setTimeout(fail, PATIENCE);
    loadYouTubeApi().then(() => {
      if (cancelled || !box || !window.YT) return;
      const el = document.createElement('div');
      box.appendChild(el);
      const { events, ...rest } = options();
      made = new window.YT.Player(el, {
        ...rest,
        events: {
          ...events,
          onReady: () => {
            if (cancelled) return;
            clearTimeout(timer);
            player.current = made!;
            setState('ready');
          },
        },
      });
    }, fail);
    return () => {
      cancelled = true;
      clearTimeout(timer);
      player.current = null;
      made?.destroy();
      box?.replaceChildren();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [attempt, ...deps]);

  useEffect(() => {
    if (state !== 'failed') return;
    addEventListener('online', retry);
    return () => removeEventListener('online', retry);
  }, [state, retry]);

  return { host, player, state, retry };
}
