import { useEffect, useMemo, useRef, type CSSProperties } from 'react';
import { useOverlay } from '../overlay';
import { sounds } from '../sounds';
import type { Team } from '../teams';
import { ordinal, tr } from '../i18n';
import { TournamentFinish } from './TournamentParts';

interface Props {
  teams: (Team & { score: number })[];
  onClose: () => void;
  /** End of the game: big winner, confetti and fanfare. */
  celebrate?: boolean;
}

export default function Ranking({ teams, onClose, celebrate }: Props) {
  const box = useRef<HTMLDivElement>(null);
  useOverlay((e) => {
    if (e.key !== 'Escape') return;
    e.stopPropagation();
    onClose();
  });

  // Takes the focus, so Enter can't press the game's button that was used last; gives it back when closed.
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    box.current?.focus({ preventScroll: true });
    return () => {
      if (before?.isConnected) before.focus({ preventScroll: true });
    };
  }, []);

  useEffect(() => {
    if (celebrate) sounds.win();
  }, [celebrate]);

  const sorted = [...teams].sort((a, b) => b.score - a.score);
  const winners = sorted.filter((t) => t.score === sorted[0]?.score);
  const medals = ['🥇', '🥈', '🥉'];
  // Position = 1 + teams with a strictly higher score, so ties share the medal.
  const position = (score: number) => sorted.filter((t) => t.score > score).length;

  return (
    <div className="overlay" onClick={onClose}>
      {celebrate && <Confetti colors={teams.map((t) => t.color)} />}
      {/* Many teams: smaller rows, then two columns, so the ranking stays on the screen. */}
      <div ref={box} tabIndex={-1} className={`ranking${celebrate ? ' celebrate' : ''}${teams.length > 4 ? ' many' : ''}${teams.length > 6 ? ' cols' : ''}`} onClick={(e) => e.stopPropagation()}>
        {celebrate && winners.length > 0 && (
          <div className="winner">
            <div className="winner-label">{winners.length > 1 ? tr('🏆 Pareggio!', "🏆 It's a tie!") : tr('🏆 Vince', '🏆 The winner is')}</div>
            <div className="winner-name">
              {winners.map((w, i) => (
                <span key={w.id} style={{ color: w.color }}>
                  {i > 0 && ' & '}
                  {w.name}
                </span>
              ))}
            </div>
          </div>
        )}
        <h2>{tr('Classifica', 'Scores')}</h2>
        <ol style={{ '--rows': Math.ceil(sorted.length / 2) } as CSSProperties}>
          {sorted.map((t) => (
            <li key={t.id} style={{ borderColor: t.color }}>
              <span className="pos">{medals[position(t.score)] ?? tr(`${position(t.score) + 1}°`, ordinal(position(t.score) + 1))}</span>
              <span className="name">{t.name}</span>
              <span className="score">{t.score}</span>
            </li>
          ))}
        </ol>
        <div className="ranking-actions">
          {celebrate && <TournamentFinish teams={teams} />}
          <button className="btn primary" onClick={onClose}>{tr('Chiudi', 'Close')}</button>
        </div>
      </div>
    </div>
  );
}

function Confetti({ colors }: { colors: string[] }) {
  const pieces = useMemo(() => {
    const palette = [...colors, '#ffcc00', '#ffffff'];
    return Array.from({ length: 140 }, (_, i) => ({
      left: Math.random() * 100,
      // The first third is already falling when the screen opens, so the rain doesn't start from an empty sky.
      delay: i % 3 === 0 ? -Math.random() * 3 : Math.random() * 2.5,
      duration: 3 + Math.random() * 2.5,
      color: palette[i % palette.length],
      size: 6 + Math.random() * 8,
      drift: (Math.random() - 0.5) * 24,
      spin: (Math.random() < 0.5 ? -1 : 1) * (180 + Math.random() * 540),
    }));
  }, [colors]);
  return (
    <div className="confetti" aria-hidden>
      {pieces.map((p, i) => (
        <i
          key={i}
          style={{
            left: `${p.left}%`,
            width: p.size,
            height: p.size * 0.45,
            background: p.color,
            ['--d' as string]: `${p.delay}s`,
            ['--t' as string]: `${p.duration}s`,
            ['--drift' as string]: `${p.drift}vw`,
            ['--spin' as string]: `${p.spin}deg`,
          }}
        />
      ))}
    </div>
  );
}
