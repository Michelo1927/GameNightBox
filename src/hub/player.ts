import { useCallback, useEffect, useRef, useState } from 'react';
import { loadYouTubeApi, type YTPlayer } from './youtube';
import { tr } from './i18n';

const ERRORS: Record<number, string> = {
  2: tr('link del video non valido', 'video link not valid'),
  5: tr('il browser non riesce a riprodurlo', "the browser can't play it"),
  100: tr('video inesistente o privato', 'video missing or private'),
  101: tr("l'autore non permette di riprodurlo fuori da YouTube", "the author doesn't allow playing it outside YouTube"),
  150: tr("l'autore non permette di riprodurlo fuori da YouTube", "the author doesn't allow playing it outside YouTube"),
};

/** A hidden YouTube player driven by the game: only the sound is heard (Musichiere, Continua tu!). */
export function usePlayer() {
  const host = useRef<HTMLDivElement>(null);
  const player = useRef<YTPlayer | null>(null);
  const [ready, setReady] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [error, setError] = useState<string | null>(null);
  // For playFrom: the video loaded now, whether it is really playing, and the timer that stops it.
  const loaded = useRef('');
  const isPlaying = useRef(false);
  const stopTimer = useRef<number | undefined>(undefined);
  const clearStop = () => {
    if (stopTimer.current !== undefined) clearInterval(stopTimer.current);
    stopTimer.current = undefined;
  };

  useEffect(() => {
    let cancelled = false;
    loadYouTubeApi().then(() => {
      if (cancelled || !host.current || !window.YT) return;
      const el = document.createElement('div');
      host.current.appendChild(el);
      player.current = new window.YT.Player(el, {
        width: 200,
        height: 120,
        playerVars: { controls: 0, disablekb: 1, rel: 0, playsinline: 1 },
        events: {
          onReady: () => !cancelled && setReady(true),
          onStateChange: (e: { data: number }) => {
            isPlaying.current = e.data === window.YT!.PlayerState.PLAYING;
            setPlaying(isPlaying.current);
          },
          onError: (e: { data: number }) => setError(ERRORS[e.data] ?? tr('video non riproducibile', "video can't be played")),
        },
      });
    });
    return () => {
      cancelled = true;
      clearStop();
      player.current?.destroy();
      player.current = null;
    };
  }, []);

  useEffect(() => {
    if (!playing) return;
    const t = setInterval(() => setTime(player.current?.getCurrentTime() ?? 0), 200);
    return () => clearInterval(t);
  }, [playing]);

  const cue = useCallback((videoId: string, start = 0) => {
    clearStop();
    setError(null);
    setTime(start);
    loaded.current = videoId;
    player.current?.cueVideoById({ videoId, startSeconds: start });
  }, []);
  const play = useCallback(() => {
    clearStop();
    player.current?.playVideo();
  }, []);
  const pause = useCallback(() => {
    clearStop();
    player.current?.pauseVideo();
  }, []);
  const seek = useCallback((s: number) => {
    player.current?.seekTo(s, true);
    setTime(s);
  }, []);
  /** The exact second now (the `time` state only follows it every 200 ms). */
  const now = useCallback(() => player.current?.getCurrentTime() ?? 0, []);

  /**
   * Plays a video from a second and, with `until`, pauses it by itself at that second (checked every 30 ms, so it
   * stops within a few hundredths) and then calls `onStop`. Loads the video if it isn't the one in the player.
   */
  const playFrom = useCallback((videoId: string, from: number, until?: number, onStop?: () => void) => {
    const p = player.current;
    if (!p) return;
    clearStop();
    setError(null);
    setTime(from);
    if (loaded.current !== videoId) {
      loaded.current = videoId;
      isPlaying.current = false;
      p.loadVideoById({ videoId, startSeconds: from });
    } else {
      p.seekTo(from, true);
      p.playVideo();
    }
    if (until === undefined) return;
    stopTimer.current = window.setInterval(() => {
      // Until the video really plays, the time can still be the old one (before the seek).
      if (!isPlaying.current) return;
      const t = p.getCurrentTime();
      if (t < until - 0.03) return;
      p.pauseVideo();
      clearStop();
      setTime(t);
      onStop?.();
    }, 30);
  }, []);

  return { host, ready, playing, time, error, cue, play, pause, seek, now, playFrom };
}
