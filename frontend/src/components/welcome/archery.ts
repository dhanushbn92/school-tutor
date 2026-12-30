/**
 * Where things are in the archer painting, in its own 1536 x 1024 pixels, and
 * the shots the archer takes.
 */
export const SCENE = { width: 1536, height: 1024 };

export const TARGET = { x: 961, y: 560, rx: 76, ry: 88 };

/** Bowstring: its two ends, and where the hand holds it at full draw. */
export const STRING = { top: [592, 50], bottom: [634, 832], hand: [337, 451], rest: 613 } as const;

/** The arrow picture: its box, its painted tip, and the angle it is painted at. */
export const ARROW = { x: 330, y: 390, w: 520, h: 80, tipX: 844, tipY: 407, angle: -4.9 };

export interface Point {
  x: number;
  y: number;
}

export interface Hit extends Point {
  /** Direction of travel on landing, in degrees below the horizontal. */
  angle: number;
  scale: number;
}

/** One round: short, wide, then closer and closer. */
export const ROUND: Point[] = [
  { x: 892, y: 748 },
  { x: 1012, y: 478 },
  { x: 915, y: 522 },
  { x: 994, y: 607 },
  { x: 944, y: 577 },
  { x: 961, y: 560 },
];

/** 0 at the centre, 1 at the wooden rim. */
export function distance(p: Point): number {
  return Math.hypot((p.x - TARGET.x) / TARGET.rx, (p.y - TARGET.y) / TARGET.ry);
}

export function verdict(p: Point): string {
  const d = distance(p);
  if (d < 0.18) return "Centre!";
  if (d < 0.36) return "So close";
  if (d < 0.62) return "Closer";
  if (d <= 1) return "On the target";
  return p.y > 690 ? "Short" : "Wide";
}

export function landing(p: Point): Hit {
  const short = p.y > 690;
  return { ...p, angle: short ? 46 : 14 + (p.y - 480) * 0.09, scale: short ? 0.3 : 0.26 };
}

const START: Point = { x: ARROW.tipX, y: ARROW.tipY };

/** The arrow's tip, angle and size along its arc; `t` runs from 0 to 1. */
export function flight(to: Hit, t: number) {
  const lift: Point = { x: START.x + (to.x - START.x) * 0.62, y: Math.min(START.y, to.y) - 34 };
  const u = 1 - t;
  const x = u * u * START.x + 2 * u * t * lift.x + t * t * to.x;
  const y = u * u * START.y + 2 * u * t * lift.y + t * t * to.y;
  // It shrinks quickest at first, as things do when they fly away from you.
  const scale = 1 + (to.scale - 1) * (1 - (1 - t) ** 1.7);
  const angle = ARROW.angle + (to.angle - ARROW.angle) * t ** 1.4;
  return { x, y, scale, angle };
}

/** Moves the arrow picture so its tip is at x, y, pointing along `angle`. */
export function arrowTransform(p: { x: number; y: number; scale: number; angle: number }): string {
  return `translate(${p.x.toFixed(1)} ${p.y.toFixed(1)}) rotate(${(p.angle - ARROW.angle).toFixed(2)}) scale(${p.scale.toFixed(3)}) translate(${-ARROW.tipX} ${-ARROW.tipY})`;
}
