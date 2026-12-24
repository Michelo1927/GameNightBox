import { useLayoutEffect, useRef } from 'react';

// Bars that fill or empty. They slide inside their track (which hides what sticks out) instead of changing width:
// a width makes the browser lay out the whole page again at every frame, a transform doesn't, and the end stays round.

const at = (fraction: number) => `translateX(${(Math.min(1, Math.max(0, fraction)) - 1) * 100}%)`;

/** The style of a bar filled up to a fraction (0-1), for progress that comes in steps. */
export const fill = (fraction: number) => ({ transform: at(fraction) });

interface TimeBarProps {
  /** How long the whole bar takes. */
  ms: number;
  /** When it started (Date.now()): a new value starts it again. */
  since: number;
  /** Stopped: the bar goes back to its start. */
  running?: boolean;
  /** Empties instead of filling. */
  empties?: boolean;
  className?: string;
}

/** A bar that follows the time by itself: one animation from start to end, with no redraws of the page. */
export function TimeBar({ ms, since, running = true, empties, className }: TimeBarProps) {
  const el = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (!running) return;
    const a = el.current?.animate([{ transform: at(empties ? 1 : 0) }, { transform: at(empties ? 0 : 1) }], { duration: ms, fill: 'both' });
    if (a) a.currentTime = Date.now() - since;
    return () => a?.cancel();
  }, [ms, since, running, empties]);
  return <div ref={el} className={className} style={fill(empties ? 1 : 0)} />;
}
