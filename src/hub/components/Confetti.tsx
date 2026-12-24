import { useEffect, useRef } from 'react';

/** How long new pieces keep falling: then the last ones land and nothing moves any more. */
const RAIN_MS = 7000;
const PIECES = 140;

interface Piece {
  /** Start of this fall (ms from the opening), how long it takes, and how long a somersault takes. */
  start: number;
  fall: number;
  tumble: number;
  left: number;
  drift: number;
  spin: number;
  size: number;
  color: string;
}

/**
 * The rain of confetti at the end of a game. Drawn on one canvas: as page elements, 140 pieces meant 280
 * animations that never stopped. Each piece sways along a lazy S while it tumbles, showing its thin edge as it turns.
 */
export default function Confetti({ colors }: { colors: string[] }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  // The list is a new one at every redraw of the page: only different colours start the rain again.
  const list = colors.join('|');

  useEffect(() => {
    const el = canvas.current;
    const ctx = el?.getContext('2d');
    if (!el || !ctx || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const palette = [...list.split('|').filter(Boolean), '#ffcc00', '#ffffff'];
    const drop = (i: number, start: number): Piece => {
      const fall = 3000 + Math.random() * 2500;
      return {
        start,
        fall,
        tumble: fall / 3.5,
        left: Math.random(),
        drift: (Math.random() - 0.5) * 0.24,
        spin: (Math.random() < 0.5 ? -1 : 1) * (Math.PI + Math.random() * Math.PI * 3),
        size: 6 + Math.random() * 8,
        color: palette[i % palette.length],
      };
    };
    // The first third is already falling when the screen opens, so the rain doesn't start from an empty sky.
    let pieces = Array.from({ length: PIECES }, (_, i) => drop(i, i % 3 === 0 ? -Math.random() * 3000 : Math.random() * 2500));

    let w = 0;
    let h = 0;
    let scale = 1;
    const resize = () => {
      w = innerWidth;
      h = innerHeight;
      scale = Math.min(devicePixelRatio || 1, 2);
      el.width = Math.round(w * scale);
      el.height = Math.round(h * scale);
    };
    resize();
    addEventListener('resize', resize);

    let frame = 0;
    let last = performance.now();
    let now = 0;
    const draw = (t: number) => {
      // A page left in the background doesn't make the rain jump ahead.
      now += Math.min(50, Math.max(0, t - last));
      last = t;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, el.width, el.height);
      pieces = pieces.flatMap((p, i) => {
        if (now < p.start + p.fall) return [p];
        return now < RAIN_MS ? [drop(i, now)] : [];
      });
      for (const p of pieces) {
        const age = now - p.start;
        if (age < 0) continue;
        const k = age / p.fall;
        const x = (p.left + p.drift * (k - 0.9 * Math.sin(k * Math.PI * 2))) * w;
        const y = (-0.04 + 1.12 * k) * h;
        const turns = age / p.tumble;
        const a = p.spin * turns;
        const thin = Math.cos(turns * Math.PI * 4);
        ctx.setTransform(Math.cos(a) * scale, Math.sin(a) * scale, -Math.sin(a) * thin * scale, Math.cos(a) * thin * scale, x * scale, y * scale);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size / 2, -p.size * 0.225, p.size, p.size * 0.45);
      }
      if (pieces.length) frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(frame);
      removeEventListener('resize', resize);
    };
  }, [list]);

  return <canvas ref={canvas} className="confetti" aria-hidden />;
}
