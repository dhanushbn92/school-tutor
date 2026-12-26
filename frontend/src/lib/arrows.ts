/** One arrow stuck in the big target, in the target's own 400 x 400 space. */
export interface Arrow {
  x: number;
  y: number;
  /** Degrees added to the arrow's lean, so a cluster does not look stamped. */
  lean: number;
}

const CENTRE = 200;
const GOLDEN_ANGLE = 137.5;

function at(radius: number, degrees: number, i: number): Arrow {
  const a = (degrees * Math.PI) / 180;
  return {
    x: CENTRE + radius * Math.cos(a),
    y: CENTRE + radius * Math.sin(a),
    lean: ((i * 5) % 13) - 6,
  };
}

/** Arrows grouped in and around the bullseye, for days practised. */
export function clusterArrows(count: number): Arrow[] {
  return Array.from({ length: count }, (_, i) =>
    at(i === 0 ? 0 : 14 + 9 * Math.sqrt(i), i * GOLDEN_ANGLE, i),
  );
}

/** One arrow per answer: right ones in the bullseye, the rest on outer rings. */
export function scoreArrows(correct: boolean[]): Arrow[] {
  let hits = 0;
  let misses = 0;
  return correct.map((ok, i) =>
    ok
      ? at(7 * Math.sqrt(hits), hits++ * GOLDEN_ANGLE, i)
      : at(92 + ((misses * 29) % 72), 24 + misses++ * GOLDEN_ANGLE, i),
  );
}
