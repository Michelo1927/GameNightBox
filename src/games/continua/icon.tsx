import { Glyph } from '../../hub/components/GameIcon';

/** A microphone spraying drops: sing the line, or get wet. */
export default (
  <Glyph>
    <rect className="w" x="14" y="8" width="20" height="30" rx="10" />
    <path className="ds" d="M14 21 H34 M14 27 H34" strokeWidth="2.5" />
    <path className="w" d="M21 38 H27 L26 56 H22 Z" />
    <path className="w" d="M44 12 c3 4 5 7 5 9.5 a5 5 0 0 1 -10 0 c0 -2.5 2 -5.5 5 -9.5 Z" />
    <path className="w" d="M52 30 c2.2 3 3.6 5 3.6 6.8 a3.6 3.6 0 0 1 -7.2 0 c0 -1.8 1.4 -3.8 3.6 -6.8 Z" />
    <path className="w" d="M41 40 c1.8 2.4 3 4 3 5.5 a3 3 0 0 1 -6 0 c0 -1.5 1.2 -3.1 3 -5.5 Z" />
  </Glyph>
);
